// onboarding-management.service.ts
import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';

import { CreateTaskStatusDto } from './dto/create-task-status.dto';
import { UpdateTaskStatusDto } from './dto/update-task-status.dto';
import { CreateTaskPriorityDto } from './dto/create-task-priority.dto';
import { UpdateTaskPriorityDto } from './dto/update-task-priority.dto';
import { CreateTaskTypeDto } from './dto/create-task-type.dto';
import { UpdateTaskTypeDto } from './dto/update-task-type.dto';
import {
  CreateOnboardingProgramDto,
  ProgramReviewLinkDto,
  ProgramTaskDto,
} from './dto/create-onboarding-program.dto';
import { UpdateOnboardingProgramDto } from './dto/update-onboarding-program.dto';
import { CreateReviewTemplateDto } from './dto/create-review-template.dto';
import { UpdateReviewTemplateDto } from './dto/update-review-template.dto';
import { CloneProgramDto } from './dto/clone-program.dto';
import { PaginationDto } from './dto/pagination.dto';

@Injectable()
export class OnboardingManagementService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  private async resolveActorEmployeeId(
    userId?: string,
  ): Promise<string | null> {
    if (!userId) return null;
    const user = await this.prisma.users.findUnique({
      where: { id: userId },
      select: { employee_id: true },
    });
    return user?.employee_id || null;
  }

  private getProgramInclude() {
    return {
      organization_nodes: { select: { id: true, name: true } },
      employees_onboarding_programs_onboarding_coordinator_employee_idToemployees:
        {
          select: { id: true, full_name: true, employee_code: true },
        },
      _count: {
        select: {
          employee_onboarding: {
            where: {
              status: { notIn: ['COMPLETED', 'CANCELLED'] },
            },
          },
        },
      },
      onboarding_program_tasks: {
        include: {
          onboarding_task_types: {
            include: {
              organization_nodes: {
                select: { id: true, name: true },
              },
              task_priorities: {
                select: { id: true, name: true, color: true },
              },
            },
          },
          task_priorities: {
            select: { id: true, name: true, color: true },
          },
          onboarding_program_task_dependencies_onboarding_program_task_dependencies_onboarding_program_task_idToonboarding_program_tasks:
            {
              select: {
                depends_on_program_task_id: true,
                dependency_type: true,
              },
            },
          review_template_questions: {
            select: {
              id: true,
              question: true,
              answer_type: true,
              review_template_id: true,
            },
          },
        },
        orderBy: { sequence_no: 'asc' as const },
      },
      onboarding_program_document_requirements: {
        include: {
          document_types: {
            select: { id: true, name: true, code: true },
          },
        },
        orderBy: { created_at: 'asc' as const },
      },
    };
  }

  /**
   * Helper to extract dependency task_type_ids from a ProgramTaskDto.
   */
  private getDependsOnTaskTypeIds(task: ProgramTaskDto): string[] {
    if (task.dependencies && task.dependencies.length > 0) {
      return task.dependencies.map((d) => d.task_type_id);
    }
    return [];
  }

  /**
   * Helper to get the dependency type for a specific dependent task type.
   * Defaults to 'FS' (Finish-to-Start) if not specified.
   */
  private getDependencyType(
    task: ProgramTaskDto,
    dependsOnTaskTypeId: string,
  ): string {
    if (task.dependencies) {
      const dep = task.dependencies.find(
        (d) => d.task_type_id === dependsOnTaskTypeId,
      );
      return dep?.dependency_type || 'FS';
    }
    return 'FS';
  }

  // Check for circular dependencies
  private detectCircularDependencies(tasks: ProgramTaskDto[]): string | null {
    const graph = new Map<string, string[]>();

    // Build graph
    for (const task of tasks) {
      const depIds = this.getDependsOnTaskTypeIds(task);
      graph.set(task.task_type_id, depIds);
    }

    const visited = new Set<string>();
    const recursionStack = new Set<string>();

    const hasCycle = (node: string, path: string[] = []): boolean => {
      visited.add(node);
      recursionStack.add(node);
      path.push(node);

      const neighbors = graph.get(node) || [];
      for (const neighbor of neighbors) {
        // Only check neighbors that are in our task list
        if (!graph.has(neighbor)) continue;

        if (!visited.has(neighbor)) {
          if (hasCycle(neighbor, [...path])) return true;
        } else if (recursionStack.has(neighbor)) {
          return true;
        }
      }

      recursionStack.delete(node);
      return false;
    };

    for (const [node] of graph) {
      if (!visited.has(node)) {
        if (hasCycle(node)) return node;
      }
    }

    return null;
  }

  private async processReviewLinks(
    tx: any,
    reviewLinks: ProgramReviewLinkDto[],
    taskMap: Map<string, string>,
  ) {
    for (const reviewLink of reviewLinks) {
      const tmpl = await tx.review_templates.findUnique({
        where: { id: reviewLink.review_template_id },
        include: {
          review_template_questions: { select: { id: true } },
        },
      });
      if (!tmpl) continue;

      const allQuestionIds = tmpl.review_template_questions.map(
        (q: any) => q.id,
      );

      if (reviewLink.link_scope === 'task' && reviewLink.linked_task_type_id) {
        const programTaskId = taskMap.get(reviewLink.linked_task_type_id);
        if (programTaskId && allQuestionIds.length > 0) {
          await tx.review_template_questions.updateMany({
            where: { id: { in: allQuestionIds } },
            data: { responding_program_task_id: programTaskId },
          });
        }
        if (reviewLink.question_task_mappings) {
          for (const mapping of reviewLink.question_task_mappings) {
            if (
              mapping.responding_program_task_type_id &&
              mapping.question_id
            ) {
              const overrideTaskId = taskMap.get(
                mapping.responding_program_task_type_id,
              );
              if (overrideTaskId) {
                await tx.review_template_questions.update({
                  where: { id: mapping.question_id },
                  data: {
                    responding_program_task_id: overrideTaskId,
                  },
                });
              }
            }
          }
        }
      } else {
        if (reviewLink.question_task_mappings) {
          for (const mapping of reviewLink.question_task_mappings) {
            if (mapping.question_id) {
              if (mapping.responding_program_task_type_id) {
                const programTaskId = taskMap.get(
                  mapping.responding_program_task_type_id,
                );
                if (programTaskId) {
                  await tx.review_template_questions.update({
                    where: { id: mapping.question_id },
                    data: {
                      responding_program_task_id: programTaskId,
                    },
                  });
                }
              } else {
                await tx.review_template_questions.update({
                  where: { id: mapping.question_id },
                  data: { responding_program_task_id: null },
                });
              }
            }
          }
        }
      }
    }
  }

  // ==========================================
  // TASK STATUSES
  // ==========================================
  async findAllTaskStatuses(pagination: PaginationDto) {
    const page = pagination.page ?? 1;
    const limit = pagination.limit ?? 20;
    const skip = (page - 1) * limit;

    const where: any = {};
    if (pagination.search) {
      where.OR = [
        { name: { contains: pagination.search, mode: 'insensitive' } },
        { code: { contains: pagination.search, mode: 'insensitive' } },
      ];
    }

    const [data, total] = await Promise.all([
      this.prisma.task_statuses.findMany({
        where,
        orderBy: { display_order: 'asc' },
        skip,
        take: limit,
      }),
      this.prisma.task_statuses.count({ where }),
    ]);

    return {
      data,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async createTaskStatus(
    dto: CreateTaskStatusDto,
    actor?: {
      userId?: string;
      username?: string;
      ip?: string;
      userAgent?: string;
    },
  ) {
    const existing = await this.prisma.task_statuses.findUnique({
      where: { code: dto.code },
    });
    if (existing)
      throw new ConflictException('Task status with this code already exists');

    const status = await this.prisma.task_statuses.create({
      data: {
        code: dto.code,
        name: dto.name,
        description: dto.description || null,
        display_order: dto.display_order ?? 1,
        color: dto.color || null,
        is_active: dto.is_active ?? true,
      },
    });

    await this.auditService.log({
      userId: actor?.userId,
      username: actor?.username,
      action: 'CREATE_TASK_STATUS',
      entityType: 'TASK_STATUS',
      entityId: status.id,
      newValues: status,
      ipAddress: actor?.ip,
      userAgent: actor?.userAgent,
    });
    return status;
  }

  async updateTaskStatus(
    id: string,
    dto: UpdateTaskStatusDto,
    actor?: {
      userId?: string;
      username?: string;
      ip?: string;
      userAgent?: string;
    },
  ) {
    const existing = await this.prisma.task_statuses.findUnique({
      where: { id },
    });
    if (!existing) throw new NotFoundException('Task status not found');

    if (dto.code && dto.code !== existing.code) {
      const dup = await this.prisma.task_statuses.findUnique({
        where: { code: dto.code },
      });
      if (dup)
        throw new ConflictException(
          'Task status with this code already exists',
        );
    }

    const updated = await this.prisma.task_statuses.update({
      where: { id },
      data: {
        ...(dto.code !== undefined && { code: dto.code }),
        ...(dto.name !== undefined && { name: dto.name }),
        ...(dto.description !== undefined && {
          description: dto.description || null,
        }),
        ...(dto.display_order !== undefined && {
          display_order: dto.display_order,
        }),
        ...(dto.color !== undefined && { color: dto.color || null }),
        ...(dto.is_active !== undefined && {
          is_active: dto.is_active,
        }),
      },
    });

    await this.auditService.log({
      userId: actor?.userId,
      username: actor?.username,
      action: 'UPDATE_TASK_STATUS',
      entityType: 'TASK_STATUS',
      entityId: id,
      oldValues: existing,
      newValues: updated,
      ipAddress: actor?.ip,
      userAgent: actor?.userAgent,
    });
    return updated;
  }

  // ==========================================
  // TASK PRIORITIES
  // ==========================================
  async findAllTaskPriorities(pagination: PaginationDto) {
    const page = pagination.page ?? 1;
    const limit = pagination.limit ?? 20;
    const skip = (page - 1) * limit;

    const where: any = {};
    if (pagination.search) {
      where.OR = [
        { name: { contains: pagination.search, mode: 'insensitive' } },
        { code: { contains: pagination.search, mode: 'insensitive' } },
      ];
    }

    const [data, total] = await Promise.all([
      this.prisma.task_priorities.findMany({
        where,
        orderBy: { display_order: 'asc' },
        skip,
        take: limit,
      }),
      this.prisma.task_priorities.count({ where }),
    ]);

    return {
      data,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async createTaskPriority(
    dto: CreateTaskPriorityDto,
    actor?: {
      userId?: string;
      username?: string;
      ip?: string;
      userAgent?: string;
    },
  ) {
    const existing = await this.prisma.task_priorities.findUnique({
      where: { code: dto.code },
    });
    if (existing)
      throw new ConflictException(
        'Task priority with this code already exists',
      );

    const priority = await this.prisma.task_priorities.create({
      data: {
        code: dto.code,
        name: dto.name,
        description: dto.description || null,
        display_order: dto.display_order ?? 1,
        sla_multiplier: dto.sla_multiplier ?? 1.0,
        color: dto.color || null,
        is_active: dto.is_active ?? true,
      },
    });

    await this.auditService.log({
      userId: actor?.userId,
      username: actor?.username,
      action: 'CREATE_TASK_PRIORITY',
      entityType: 'TASK_PRIORITY',
      entityId: priority.id,
      newValues: priority,
      ipAddress: actor?.ip,
      userAgent: actor?.userAgent,
    });
    return priority;
  }

  async updateTaskPriority(
    id: string,
    dto: UpdateTaskPriorityDto,
    actor?: {
      userId?: string;
      username?: string;
      ip?: string;
      userAgent?: string;
    },
  ) {
    const existing = await this.prisma.task_priorities.findUnique({
      where: { id },
    });
    if (!existing) throw new NotFoundException('Task priority not found');

    if (dto.code && dto.code !== existing.code) {
      const dup = await this.prisma.task_priorities.findUnique({
        where: { code: dto.code },
      });
      if (dup)
        throw new ConflictException(
          'Task priority with this code already exists',
        );
    }

    const updated = await this.prisma.task_priorities.update({
      where: { id },
      data: {
        ...(dto.code !== undefined && { code: dto.code }),
        ...(dto.name !== undefined && { name: dto.name }),
        ...(dto.description !== undefined && {
          description: dto.description || null,
        }),
        ...(dto.display_order !== undefined && {
          display_order: dto.display_order,
        }),
        ...(dto.sla_multiplier !== undefined && {
          sla_multiplier: dto.sla_multiplier,
        }),
        ...(dto.color !== undefined && { color: dto.color || null }),
        ...(dto.is_active !== undefined && {
          is_active: dto.is_active,
        }),
      },
    });

    await this.auditService.log({
      userId: actor?.userId,
      username: actor?.username,
      action: 'UPDATE_TASK_PRIORITY',
      entityType: 'TASK_PRIORITY',
      entityId: id,
      oldValues: existing,
      newValues: updated,
      ipAddress: actor?.ip,
      userAgent: actor?.userAgent,
    });
    return updated;
  }

  // ==========================================
  // TASK TYPES
  // ==========================================
  async findAllTaskTypes(pagination: PaginationDto) {
    const page = pagination.page ?? 1;
    const limit = pagination.limit ?? 20;
    const skip = (page - 1) * limit;

    const where: any = {};
    if (pagination.search) {
      where.OR = [
        { name: { contains: pagination.search, mode: 'insensitive' } },
        { code: { contains: pagination.search, mode: 'insensitive' } },
      ];
    }

    const orderBy: any = {};
    if (pagination.sortBy) {
      orderBy[pagination.sortBy] = pagination.sortOrder ?? 'desc';
    } else {
      orderBy.created_at = 'desc';
    }

    const [data, total] = await Promise.all([
      this.prisma.onboarding_task_types.findMany({
        where,
        include: {
          organization_nodes: { select: { id: true, name: true } },
          task_priorities: {
            select: { id: true, name: true, code: true, color: true },
          },
        },
        orderBy,
        skip,
        take: limit,
      }),
      this.prisma.onboarding_task_types.count({ where }),
    ]);

    return {
      data,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async createTaskType(
    dto: CreateTaskTypeDto,
    actor?: {
      userId?: string;
      username?: string;
      ip?: string;
      userAgent?: string;
    },
  ) {
    // Validate owner_node exists and is active
    const ownerNode = await this.prisma.organization_nodes.findUnique({
      where: { id: dto.owner_node_id },
      select: { is_active: true },
    });
    if (!ownerNode) throw new NotFoundException('Owner node not found');
    if (!ownerNode.is_active)
      throw new BadRequestException('Owner node is not active');

    // Validate priority exists and is active
    const priority = await this.prisma.task_priorities.findUnique({
      where: { id: dto.priority_id },
      select: { is_active: true },
    });
    if (!priority) throw new NotFoundException('Priority not found');
    if (!priority.is_active)
      throw new BadRequestException('Priority is not active');

    const existing = await this.prisma.onboarding_task_types.findUnique({
      where: { code: dto.code },
    });
    if (existing)
      throw new ConflictException('Task type with this code already exists');

    const createdBy = await this.resolveActorEmployeeId(actor?.userId);

    const taskType = await this.prisma.onboarding_task_types.create({
      data: {
        code: dto.code,
        name: dto.name,
        description: dto.description || null,
        owner_node_id: dto.owner_node_id,
        priority_id: dto.priority_id,
        estimated_hours: dto.estimated_hours ?? 1,
        requires_evidence: dto.requires_evidence ?? false,
        is_mandatory: dto.is_mandatory ?? true,
        default_due_days: dto.default_due_days ?? 0,
        created_by: createdBy,
      },
      include: {
        organization_nodes: { select: { id: true, name: true } },
        task_priorities: {
          select: { id: true, name: true, code: true, color: true },
        },
      },
    });

    await this.auditService.log({
      userId: actor?.userId,
      username: actor?.username,
      action: 'CREATE_TASK_TYPE',
      entityType: 'ONBOARDING_TASK_TYPE',
      entityId: taskType.id,
      newValues: taskType,
      ipAddress: actor?.ip,
      userAgent: actor?.userAgent,
    });
    return taskType;
  }

  async updateTaskType(
    id: string,
    dto: UpdateTaskTypeDto,
    actor?: {
      userId?: string;
      username?: string;
      ip?: string;
      userAgent?: string;
    },
  ) {
    const existing = await this.prisma.onboarding_task_types.findUnique({
      where: { id },
    });
    if (!existing) throw new NotFoundException('Task type not found');

    // Check if trying to deactivate while used in active programs
    if (dto.is_active === false && existing.is_active === true) {
      const activeProgramCount =
        await this.prisma.onboarding_program_tasks.count({
          where: {
            task_type_id: id,
            onboarding_programs: {
              is_active: true,
              employee_onboarding: {
                some: {
                  status: { notIn: ['COMPLETED', 'CANCELLED'] },
                },
              },
            },
          },
        });

      if (activeProgramCount > 0) {
        throw new ConflictException(
          `Cannot deactivate: Used in ${activeProgramCount} active program(s) with ongoing onboardings`,
        );
      }
    }

    if (dto.code && dto.code !== existing.code) {
      const dup = await this.prisma.onboarding_task_types.findUnique({
        where: { code: dto.code },
      });
      if (dup)
        throw new ConflictException('Task type with this code already exists');
    }

    const updated = await this.prisma.onboarding_task_types.update({
      where: { id },
      data: {
        ...(dto.code !== undefined && { code: dto.code }),
        ...(dto.name !== undefined && { name: dto.name }),
        ...(dto.description !== undefined && {
          description: dto.description || null,
        }),
        ...(dto.owner_node_id !== undefined && {
          owner_node_id: dto.owner_node_id,
        }),
        ...(dto.priority_id !== undefined && {
          priority_id: dto.priority_id,
        }),
        ...(dto.estimated_hours !== undefined && {
          estimated_hours: dto.estimated_hours,
        }),
        ...(dto.requires_evidence !== undefined && {
          requires_evidence: dto.requires_evidence,
        }),
        ...(dto.is_mandatory !== undefined && {
          is_mandatory: dto.is_mandatory,
        }),
        ...(dto.default_due_days !== undefined && {
          default_due_days: dto.default_due_days,
        }),
        ...(dto.is_active !== undefined && {
          is_active: dto.is_active,
        }),
        updated_at: new Date(),
      },
      include: {
        organization_nodes: { select: { id: true, name: true } },
        task_priorities: {
          select: { id: true, name: true, code: true, color: true },
        },
      },
    });

    await this.auditService.log({
      userId: actor?.userId,
      username: actor?.username,
      action: 'UPDATE_TASK_TYPE',
      entityType: 'ONBOARDING_TASK_TYPE',
      entityId: id,
      oldValues: existing,
      newValues: updated,
      ipAddress: actor?.ip,
      userAgent: actor?.userAgent,
    });
    return updated;
  }

  // ==========================================
  // ONBOARDING PROGRAMS
  // ==========================================
  async findAllPrograms(pagination: PaginationDto) {
    const page = pagination.page ?? 1;
    const limit = pagination.limit ?? 20;
    const skip = (page - 1) * limit;

    const where: any = {};
    if (pagination.search) {
      where.OR = [
        { name: { contains: pagination.search, mode: 'insensitive' } },
        { code: { contains: pagination.search, mode: 'insensitive' } },
      ];
    }

    const programs = await this.prisma.onboarding_programs.findMany({
      where,
      include: this.getProgramInclude(),
      orderBy: [{ code: 'asc' }, { version_no: 'desc' }],
      skip,
      take: limit,
    });

    const total = await this.prisma.onboarding_programs.count({ where });

    // Transform to include active_onboarding_count from _count
    const transformedPrograms = programs.map((p: any) => ({
      ...p,
      active_onboarding_count: p._count.employee_onboarding,
      _count: undefined, // Remove the _count object
    }));

    return {
      data: transformedPrograms,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOneProgram(id: string) {
    const program = await this.prisma.onboarding_programs.findUnique({
      where: { id },
      include: this.getProgramInclude(),
    });

    if (!program) throw new NotFoundException('Onboarding program not found');

    // Get version history
    const versions = await this.prisma.onboarding_programs.findMany({
      where: { code: program.code },
      select: {
        id: true,
        version_no: true,
        is_active: true,
        created_at: true,
        duration_days: true,
      },
      orderBy: { version_no: 'desc' },
    });

    // Build review link info
    const programTaskIds = program.onboarding_program_tasks.map(
      (t: any) => t.id,
    );
    const programTaskTypeMap = new Map<string, string>();
    for (const t of program.onboarding_program_tasks) {
      programTaskTypeMap.set(t.id, t.task_type_id);
    }

    let linkedQuestions: any[] = [];
    if (programTaskIds.length > 0) {
      linkedQuestions = await this.prisma.review_template_questions.findMany({
        where: {
          responding_program_task_id: { in: programTaskIds },
        },
        select: {
          id: true,
          review_template_id: true,
          responding_program_task_id: true,
        },
      });
    }

    const reviewTemplateIds = [
      ...new Set(linkedQuestions.map((q) => q.review_template_id)),
    ];

    const linked_review_templates = await Promise.all(
      reviewTemplateIds.map(async (rtId) => {
        const tmpl = await this.prisma.review_templates.findUnique({
          where: { id: rtId },
          include: {
            review_template_questions: {
              include: {
                review_template_question_options: {
                  orderBy: { display_order: 'asc' },
                },
              },
              orderBy: { sequence_no: 'asc' },
            },
          },
        });
        if (!tmpl) return null;

        const templateLinkedQuestions = linkedQuestions.filter(
          (q) => q.review_template_id === rtId,
        );
        const linkedTaskIds = [
          ...new Set(
            templateLinkedQuestions.map((q) => q.responding_program_task_id),
          ),
        ];

        let link_scope: 'program' | 'task' | 'mixed' = 'program';
        let linked_task_type_id = '';

        if (
          linkedTaskIds.length === 1 &&
          templateLinkedQuestions.length ===
            tmpl.review_template_questions.length
        ) {
          link_scope = 'task';
          linked_task_type_id = programTaskTypeMap.get(linkedTaskIds[0]) || '';
        } else if (linkedTaskIds.length > 1) {
          link_scope = 'mixed';
        }

        const question_task_mappings = tmpl.review_template_questions.map(
          (q: any) => {
            const linked = linkedQuestions.find(
              (lq) => lq.id === q.id && lq.review_template_id === rtId,
            );
            const taskTypeId = linked
              ? programTaskTypeMap.get(linked.responding_program_task_id) || ''
              : '';
            return {
              question_id: q.id,
              link_type: taskTypeId ? 'task' : 'program',
              responding_program_task_type_id: taskTypeId,
            };
          },
        );

        return {
          review_template_id: rtId,
          link_scope,
          linked_task_type_id,
          question_task_mappings,
          template: tmpl,
        };
      }),
    );

    return {
      ...program,
      active_onboarding_count:
        (program as any)._count?.employee_onboarding || 0,
      _count: undefined,
      versions,
      linked_review_templates: linked_review_templates.filter(Boolean),
    };
  }

  // ==========================================
  // VALIDATE PROGRAM (check for issues before save)
  // ==========================================
  async validateProgram(
    dto: CreateOnboardingProgramDto | UpdateOnboardingProgramDto,
  ) {
    const errors: string[] = [];
    const warnings: string[] = [];

    if (!dto.tasks || dto.tasks.length === 0) {
      warnings.push('Program has no tasks assigned');
    }

    if (dto.tasks && dto.tasks.length > 0) {
      // Check for circular dependencies
      const cycleNode = this.detectCircularDependencies(dto.tasks);
      if (cycleNode) {
        errors.push(
          `Circular dependency detected involving task type ${cycleNode}`,
        );
      }

      // Check for duplicate task types
      const taskTypeIds = dto.tasks.map((t) => t.task_type_id);
      const uniqueIds = new Set(taskTypeIds);
      if (uniqueIds.size !== taskTypeIds.length) {
        errors.push(
          'Duplicate task types found — each task type can only appear once',
        );
      }

      // Check dependency violations
      for (const task of dto.tasks) {
        const depIds = this.getDependsOnTaskTypeIds(task);
        if (depIds.length > 0) {
          for (const depId of depIds) {
            const depTask = dto.tasks.find((t) => t.task_type_id === depId);
            if (!depTask) {
              const ttName = await this.prisma.onboarding_task_types.findUnique(
                {
                  where: { id: depId },
                  select: { name: true },
                },
              );
              errors.push(
                `Task depends on "${ttName?.name || depId}" which is not in this program`,
              );
            } else if (task.due_after_days && depTask.due_after_days) {
              // FS check: dependent task due date should be after predecessor
              if (task.due_after_days <= depTask.due_after_days) {
                warnings.push(
                  `Task "${task.task_type_id}" finishes before its dependency — verify schedule`,
                );
              }
            }
          }
        }

        // Verify task type exists and is active
        const tt = await this.prisma.onboarding_task_types.findUnique({
          where: { id: task.task_type_id },
          select: { is_active: true, name: true },
        });
        if (!tt) {
          errors.push(`Task type "${task.task_type_id}" not found`);
        } else if (!tt.is_active) {
          warnings.push(`Task type "${tt.name}" is inactive`);
        }
      }
    }

    // Verify document types
    if (dto.document_requirements) {
      for (const docReq of dto.document_requirements) {
        const dt = await this.prisma.document_types.findUnique({
          where: { id: docReq.document_type_id },
          select: { is_active: true, name: true },
        });
        if (!dt) {
          errors.push(`Document type "${docReq.document_type_id}" not found`);
        } else if (!dt.is_active) {
          warnings.push(`Document type "${dt.name}" is inactive`);
        }
      }
    }

    // Validate coordinator if provided
    if (dto.onboarding_coordinator_employee_id) {
      const coord = await this.prisma.employees.findUnique({
        where: { id: dto.onboarding_coordinator_employee_id },
        select: { is_active: true, full_name: true },
      });
      if (!coord) {
        errors.push('Coordinator employee not found');
      } else if (!coord.is_active) {
        errors.push(`Coordinator ${coord.full_name} is not active`);
      }
    }

    return { valid: errors.length === 0, errors, warnings };
  }

  async createProgram(
    dto: CreateOnboardingProgramDto,
    actor?: {
      userId?: string;
      username?: string;
      ip?: string;
      userAgent?: string;
    },
  ) {
    // Validate coordinator exists if provided
    if (dto.onboarding_coordinator_employee_id) {
      const coord = await this.prisma.employees.findUnique({
        where: { id: dto.onboarding_coordinator_employee_id },
        select: { is_active: true },
      });
      if (!coord) throw new NotFoundException('Coordinator employee not found');
      if (!coord.is_active)
        throw new BadRequestException('Coordinator employee is not active');
    }

    const createdBy = await this.resolveActorEmployeeId(actor?.userId);

    const result = await this.prisma.$transaction(async (tx) => {
      // Check for existing code to determine version
      const existingVersions = await tx.onboarding_programs.findMany({
        where: { code: dto.code },
        select: { version_no: true },
        orderBy: { version_no: 'desc' },
      });

      const nextVersion =
        existingVersions.length > 0 ? existingVersions[0].version_no + 1 : 1;

      const program = await tx.onboarding_programs.create({
        data: {
          code: dto.code,
          name: dto.name,
          description: dto.description || null,
          version_no: nextVersion,
          duration_days: dto.duration_days ?? 30,
          onboarding_coordinator_node_id:
            dto.onboarding_coordinator_node_id || null,
          onboarding_coordinator_employee_id:
            dto.onboarding_coordinator_employee_id || null,
          created_by: createdBy,
        },
      });

      const taskMap = new Map<string, string>();

      if (dto.tasks && dto.tasks.length > 0) {
        for (const taskDto of dto.tasks) {
          const pt = await tx.onboarding_program_tasks.create({
            data: {
              onboarding_program_id: program.id,
              task_type_id: taskDto.task_type_id,
              sequence_no: taskDto.sequence_no,
              due_after_days: taskDto.due_after_days ?? null,
              priority_id: taskDto.priority_id || null,
              is_mandatory: taskDto.is_mandatory ?? true,
              remarks: taskDto.remarks || null,
              created_by: createdBy,
            },
          });
          taskMap.set(taskDto.task_type_id, pt.id);
        }

        for (const taskDto of dto.tasks) {
          const depIds = this.getDependsOnTaskTypeIds(taskDto);
          if (depIds.length > 0) {
            const thisId = taskMap.get(taskDto.task_type_id);
            if (!thisId) continue;
            for (const depTypeId of depIds) {
              const depId = taskMap.get(depTypeId);
              if (depId) {
                const depType = this.getDependencyType(taskDto, depTypeId);
                await tx.onboarding_program_task_dependencies.create({
                  data: {
                    onboarding_program_task_id: thisId,
                    depends_on_program_task_id: depId,
                    dependency_type: depType,
                    created_by: createdBy,
                  },
                });
              }
            }
          }
        }
      }

      if (dto.document_requirements?.length) {
        for (const docReq of dto.document_requirements) {
          await tx.onboarding_program_document_requirements.create({
            data: {
              onboarding_program_id: program.id,
              document_type_id: docReq.document_type_id,
              is_mandatory: docReq.is_mandatory ?? true,
              due_after_days: docReq.due_after_days ?? 0,
              remarks: docReq.remarks || null,
              created_by: createdBy,
            },
          });
        }
      }

      if (dto.review_links?.length) {
        await this.processReviewLinks(tx, dto.review_links, taskMap);
      }

      await tx.audit_logs.create({
        data: {
          user_id: actor?.userId,
          username: actor?.username,
          action: 'CREATE_ONBOARDING_PROGRAM',
          entity_type: 'ONBOARDING_PROGRAM',
          entity_id: program.id,
          new_values: {
            code: program.code,
            name: program.name,
            version_no: nextVersion,
            tasks: dto.tasks?.length || 0,
            doc_requirements_count: dto.document_requirements?.length || 0,
            review_links_count: dto.review_links?.length || 0,
          },
          ip_address: actor?.ip,
          user_agent: actor?.userAgent,
        },
      });

      return tx.onboarding_programs.findUnique({
        where: { id: program.id },
        include: this.getProgramInclude(),
      });
    });

    return result;
  }

  async updateProgram(
    id: string,
    dto: UpdateOnboardingProgramDto,
    actor?: {
      userId?: string;
      username?: string;
      ip?: string;
      userAgent?: string;
    },
  ) {
    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.onboarding_programs.findUnique({
        where: { id },
        include: {
          _count: {
            select: {
              employee_onboarding: {
                where: {
                  status: { notIn: ['COMPLETED', 'CANCELLED'] },
                },
              },
            },
          },
        },
      });

      if (!existing)
        throw new NotFoundException('Onboarding program not found');

      // Check if there are active onboardings using this program
      const activeCount = existing._count.employee_onboarding;

      if (activeCount > 0 && dto.tasks !== undefined) {
        throw new ConflictException(
          `Cannot modify tasks: ${activeCount} active onboarding(s) are using this program version. Create a new version instead.`,
        );
      }

      // Validate coordinator if being updated
      if (dto.onboarding_coordinator_employee_id) {
        const coord = await tx.employees.findUnique({
          where: { id: dto.onboarding_coordinator_employee_id },
          select: { is_active: true },
        });
        if (!coord)
          throw new NotFoundException('Coordinator employee not found');
        if (!coord.is_active)
          throw new BadRequestException('Coordinator employee is not active');
      }

      const createdBy = await this.resolveActorEmployeeId(actor?.userId);

      await tx.onboarding_programs.update({
        where: { id },
        data: {
          ...(dto.code !== undefined && { code: dto.code }),
          ...(dto.name !== undefined && { name: dto.name }),
          ...(dto.description !== undefined && {
            description: dto.description || null,
          }),
          ...(dto.duration_days !== undefined && {
            duration_days: dto.duration_days,
          }),
          ...(dto.onboarding_coordinator_node_id !== undefined && {
            onboarding_coordinator_node_id:
              dto.onboarding_coordinator_node_id || null,
          }),
          ...(dto.onboarding_coordinator_employee_id !== undefined && {
            onboarding_coordinator_employee_id:
              dto.onboarding_coordinator_employee_id || null,
          }),
          ...(dto.is_active !== undefined && {
            is_active: dto.is_active,
          }),
          updated_at: new Date(),
        },
      });

      const taskMap = new Map<string, string>();

      if (dto.tasks !== undefined) {
        const oldTasks = await tx.onboarding_program_tasks.findMany({
          where: { onboarding_program_id: id },
          select: { id: true },
        });
        const oldTaskIds = oldTasks.map((t) => t.id);

        if (oldTaskIds.length > 0) {
          await tx.review_template_questions.updateMany({
            where: {
              responding_program_task_id: { in: oldTaskIds },
            },
            data: { responding_program_task_id: null },
          });
          await tx.onboarding_program_task_dependencies.deleteMany({
            where: {
              OR: [
                {
                  onboarding_program_task_id: { in: oldTaskIds },
                },
                {
                  depends_on_program_task_id: { in: oldTaskIds },
                },
              ],
            },
          });
        }

        await tx.onboarding_program_tasks.deleteMany({
          where: { onboarding_program_id: id },
        });

        for (const taskDto of dto.tasks) {
          const pt = await tx.onboarding_program_tasks.create({
            data: {
              onboarding_program_id: id,
              task_type_id: taskDto.task_type_id,
              sequence_no: taskDto.sequence_no,
              due_after_days: taskDto.due_after_days ?? null,
              priority_id: taskDto.priority_id || null,
              is_mandatory: taskDto.is_mandatory ?? true,
              remarks: taskDto.remarks || null,
              created_by: createdBy,
            },
          });
          taskMap.set(taskDto.task_type_id, pt.id);
        }

        for (const taskDto of dto.tasks) {
          const depIds = this.getDependsOnTaskTypeIds(taskDto);
          if (depIds.length > 0) {
            const thisId = taskMap.get(taskDto.task_type_id);
            if (!thisId) continue;
            for (const depTypeId of depIds) {
              const depId = taskMap.get(depTypeId);
              if (depId) {
                const depType = this.getDependencyType(taskDto, depTypeId);
                await tx.onboarding_program_task_dependencies.create({
                  data: {
                    onboarding_program_task_id: thisId,
                    depends_on_program_task_id: depId,
                    dependency_type: depType,
                    created_by: createdBy,
                  },
                });
              }
            }
          }
        }
      } else {
        const existingTasks = await tx.onboarding_program_tasks.findMany({
          where: { onboarding_program_id: id },
          select: { id: true, task_type_id: true },
        });
        for (const t of existingTasks) {
          taskMap.set(t.task_type_id, t.id);
        }
      }

      if (dto.document_requirements !== undefined) {
        await tx.onboarding_program_document_requirements.deleteMany({
          where: { onboarding_program_id: id },
        });
        for (const docReq of dto.document_requirements) {
          await tx.onboarding_program_document_requirements.create({
            data: {
              onboarding_program_id: id,
              document_type_id: docReq.document_type_id,
              is_mandatory: docReq.is_mandatory ?? true,
              due_after_days: docReq.due_after_days ?? 0,
              remarks: docReq.remarks || null,
              created_by: createdBy,
            },
          });
        }
      }

      if (dto.review_links !== undefined) {
        const currentTaskIds = Array.from(taskMap.values());
        if (currentTaskIds.length > 0) {
          await tx.review_template_questions.updateMany({
            where: {
              responding_program_task_id: { in: currentTaskIds },
            },
            data: { responding_program_task_id: null },
          });
        }
        if (dto.review_links.length > 0) {
          await this.processReviewLinks(tx, dto.review_links, taskMap);
        }
      }

      await this.auditService.log({
        userId: actor?.userId,
        username: actor?.username,
        action: 'UPDATE_ONBOARDING_PROGRAM',
        entityType: 'ONBOARDING_PROGRAM',
        entityId: id,
        oldValues: existing,
        newValues: {
          ...dto,
          review_links_count: dto.review_links?.length || 0,
        },
        ipAddress: actor?.ip,
        userAgent: actor?.userAgent,
      });

      return tx.onboarding_programs.findUnique({
        where: { id },
        include: this.getProgramInclude(),
      });
    });
  }

  // ==========================================
  // CREATE NEW VERSION OF PROGRAM
  // ==========================================
  async createNewVersion(
    id: string,
    actor?: {
      userId?: string;
      username?: string;
      ip?: string;
      userAgent?: string;
    },
  ) {
    const source = await this.findOneProgram(id);
    if (!source) throw new NotFoundException('Source program not found');

    // Use transaction to prevent version collision
    return this.prisma.$transaction(async (tx) => {
      // Lock the row to prevent concurrent version creation
      await tx.onboarding_programs.findUnique({
        where: { id },
        select: { id: true },
      });

      // Deactivate old version
      await tx.onboarding_programs.update({
        where: { id },
        data: { is_active: false, updated_at: new Date() },
      });

      const tasks = (source.onboarding_program_tasks || []).map(
        (pt: any, i: number) => ({
          task_type_id: pt.task_type_id,
          sequence_no: pt.sequence_no,
          due_after_days: pt.due_after_days,
          priority_id: pt.priority_id,
          is_mandatory: pt.is_mandatory,
          remarks: pt.remarks,
          dependencies: (
            pt.onboarding_program_task_dependencies_onboarding_program_task_dependencies_onboarding_program_task_idToonboarding_program_tasks ||
            []
          )
            .map((d: any) => {
              const dep = source.onboarding_program_tasks.find(
                (t: any) => t.id === d.depends_on_program_task_id,
              );
              if (!dep) return null;
              return {
                task_type_id: dep.task_type_id,
                dependency_type: d.dependency_type || 'FS',
              };
            })
            .filter(Boolean),
        }),
      );

      const docReqs = (
        source.onboarding_program_document_requirements || []
      ).map((dr: any) => ({
        document_type_id: dr.document_type_id,
        is_mandatory: dr.is_mandatory,
        due_after_days: dr.due_after_days,
        remarks: dr.remarks,
      }));

      const reviewLinks = (source.linked_review_templates || []).map(
        (lrt: any) => ({
          review_template_id: lrt.review_template_id,
          link_scope: lrt.link_scope,
          linked_task_type_id: lrt.linked_task_type_id,
          question_task_mappings: (lrt.question_task_mappings || []).map(
            (qm: any) => ({
              question_id: qm.question_id,
              responding_program_task_type_id:
                qm.responding_program_task_type_id,
            }),
          ),
        }),
      );

      return this.createProgram(
        {
          code: source.code,
          name: source.name,
          description: source.description || undefined,
          duration_days: source.duration_days,
          onboarding_coordinator_node_id:
            source.onboarding_coordinator_node_id || undefined,
          onboarding_coordinator_employee_id:
            source.onboarding_coordinator_employee_id || undefined,
          tasks,
          document_requirements: docReqs,
          review_links: reviewLinks,
        },
        actor,
      );
    });
  }

  // ==========================================
  // CLONE PROGRAM (new code, new name)
  // ==========================================
  async cloneProgram(
    id: string,
    dto: CloneProgramDto,
    actor?: {
      userId?: string;
      username?: string;
      ip?: string;
      userAgent?: string;
    },
  ) {
    return this.prisma.$transaction(async (tx) => {
      const source = await this.findOneProgram(id);
      if (!source) throw new NotFoundException('Source program not found');

      // Check new code doesn't conflict (within transaction)
      const existing = await tx.onboarding_programs.findFirst({
        where: { code: dto.new_code },
      });

      if (existing)
        throw new ConflictException('Program with this code already exists');

      const tasks = (source.onboarding_program_tasks || []).map((pt: any) => ({
        task_type_id: pt.task_type_id,
        sequence_no: pt.sequence_no,
        due_after_days: pt.due_after_days,
        priority_id: pt.priority_id,
        is_mandatory: pt.is_mandatory,
        remarks: pt.remarks,
        dependencies: (
          pt.onboarding_program_task_dependencies_onboarding_program_task_dependencies_onboarding_program_task_idToonboarding_program_tasks ||
          []
        )
          .map((d: any) => {
            const dep = source.onboarding_program_tasks.find(
              (t: any) => t.id === d.depends_on_program_task_id,
            );
            if (!dep) return null;
            return {
              task_type_id: dep.task_type_id,
              dependency_type: d.dependency_type || 'FS',
            };
          })
          .filter(Boolean),
      }));

      const docReqs = (
        source.onboarding_program_document_requirements || []
      ).map((dr: any) => ({
        document_type_id: dr.document_type_id,
        is_mandatory: dr.is_mandatory,
        due_after_days: dr.due_after_days,
        remarks: dr.remarks,
      }));

      return this.createProgram(
        {
          code: dto.new_code,
          name: dto.new_name,
          description: dto.description || source.description || undefined,
          duration_days: source.duration_days,
          onboarding_coordinator_node_id:
            source.onboarding_coordinator_node_id || undefined,
          onboarding_coordinator_employee_id:
            source.onboarding_coordinator_employee_id || undefined,
          tasks,
          document_requirements: docReqs,
        },
        actor,
      );
    });
  }

  // ==========================================
  // PREVIEW / SIMULATE PROGRAM
  // ==========================================
  async previewProgram(id: string, hireDate: string) {
    const program = await this.findOneProgram(id);
    if (!program) throw new NotFoundException('Program not found');

    const startDate = new Date(hireDate);
    if (isNaN(startDate.getTime()))
      throw new BadRequestException('Invalid hire date');

    const addDays = (date: Date, days: number) => {
      const result = new Date(date);
      result.setDate(result.getDate() + days);
      return result;
    };

    const formatDate = (date: Date) => date.toISOString().split('T')[0];

    const programEndDate = addDays(startDate, program.duration_days);

    // Build task timeline
    const taskTimeline = (program.onboarding_program_tasks || []).map(
      (pt: any) => {
        const dueAfterDays = pt.due_after_days || 5;
        const ttObj = pt.onboarding_task_types;
        const defaultDur =
          ttObj?.default_due_days > 0
            ? ttObj.default_due_days
            : Math.max(1, Math.ceil((Number(ttObj?.estimated_hours) || 1) / 8));
        const dur = Math.min(defaultDur, dueAfterDays);
        const taskStart = Math.max(0, dueAfterDays - dur);

        const plannedStartDate = addDays(startDate, taskStart);
        const plannedEndDate = addDays(startDate, taskStart + dur - 1);
        const dueDate = addDays(startDate, dueAfterDays);

        const deps = (
          pt.onboarding_program_task_dependencies_onboarding_program_task_dependencies_onboarding_program_task_idToonboarding_program_tasks ||
          []
        ).map((d: any) => {
          const depTask = program.onboarding_program_tasks.find(
            (t: any) => t.id === d.depends_on_program_task_id,
          );
          return {
            task_name: depTask?.onboarding_task_types?.name || '—',
            dependency_type: d.dependency_type,
          };
        });

        return {
          sequence_no: pt.sequence_no,
          task_name: ttObj?.name || '—',
          task_code: ttObj?.code || '—',
          owner_node: ttObj?.organization_nodes?.name || '—',
          priority: ttObj?.task_priorities?.name || '—',
          priority_color: ttObj?.task_priorities?.color || null,
          is_mandatory: pt.is_mandatory,
          planned_start: formatDate(plannedStartDate),
          planned_end: formatDate(plannedEndDate),
          due_date: formatDate(dueDate),
          duration_days: dur,
          start_day: taskStart,
          dependencies: deps,
          is_blocked: deps.length > 0,
        };
      },
    );

    // Document timeline
    const documentTimeline = (
      program.onboarding_program_document_requirements || []
    ).map((dr: any) => {
      const dueDate = addDays(startDate, dr.due_after_days || 0);
      return {
        document_name: dr.document_types?.name || '—',
        document_code: dr.document_types?.code || '—',
        is_mandatory: dr.is_mandatory,
        due_date: formatDate(dueDate),
        due_after_days: dr.due_after_days,
      };
    });

    // Review timeline
    const reviewTimeline = (program.linked_review_templates || []).map(
      (lrt: any) => {
        const tmpl = lrt.template;
        const triggerDate = addDays(startDate, tmpl?.trigger_after_days || 30);
        return {
          template_name: tmpl?.name || '—',
          template_code: tmpl?.code || '—',
          trigger_after_days: tmpl?.trigger_after_days || 30,
          trigger_date: formatDate(triggerDate),
          trigger_type: tmpl?.trigger_type || 'AFTER_DAYS',
          is_mandatory: tmpl?.is_mandatory || false,
          questions_count: tmpl?.review_template_questions?.length || 0,
          link_scope: lrt.link_scope,
        };
      },
    );

    return {
      program: {
        id: program.id,
        code: program.code,
        name: program.name,
        version_no: program.version_no,
        duration_days: program.duration_days,
      },
      simulation: {
        hire_date: formatDate(startDate),
        program_end_date: formatDate(programEndDate),
        total_tasks: taskTimeline.length,
        total_documents: documentTimeline.length,
        total_reviews: reviewTimeline.length,
        mandatory_tasks: taskTimeline.filter((t) => t.is_mandatory).length,
        blocked_tasks: taskTimeline.filter((t) => t.is_blocked).length,
      },
      task_timeline: taskTimeline,
      document_timeline: documentTimeline,
      review_timeline: reviewTimeline,
    };
  }

  // ==========================================
  // REVIEW TEMPLATES
  // ==========================================
  async findAllReviewTemplates(pagination: PaginationDto) {
    const page = pagination.page ?? 1;
    const limit = pagination.limit ?? 20;
    const skip = (page - 1) * limit;

    const where: any = {};
    if (pagination.search) {
      where.OR = [
        { name: { contains: pagination.search, mode: 'insensitive' } },
        { code: { contains: pagination.search, mode: 'insensitive' } },
      ];
    }

    const orderBy: any = {};
    if (pagination.sortBy) {
      orderBy[pagination.sortBy] = pagination.sortOrder ?? 'desc';
    } else {
      orderBy.created_at = 'desc';
    }

    const [data, total] = await Promise.all([
      this.prisma.review_templates.findMany({
        where,
        include: {
          review_template_questions: {
            include: {
              review_template_question_options: {
                orderBy: { display_order: 'asc' },
              },
              onboarding_program_tasks: {
                select: {
                  id: true,
                  task_type_id: true,
                  onboarding_program_id: true,
                  onboarding_task_types: {
                    select: { name: true },
                  },
                  onboarding_programs: {
                    select: { name: true },
                  },
                },
              },
            },
            orderBy: { sequence_no: 'asc' },
          },
        },
        orderBy,
        skip,
        take: limit,
      }),
      this.prisma.review_templates.count({ where }),
    ]);

    return {
      data,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async createReviewTemplate(
    dto: CreateReviewTemplateDto,
    actor?: {
      userId?: string;
      username?: string;
      ip?: string;
      userAgent?: string;
    },
  ) {
    const existing = await this.prisma.review_templates.findUnique({
      where: { code: dto.code },
    });
    if (existing)
      throw new ConflictException(
        'Review template with this code already exists',
      );

    const createdBy = await this.resolveActorEmployeeId(actor?.userId);

    return this.prisma.$transaction(async (tx) => {
      const template = await tx.review_templates.create({
        data: {
          code: dto.code,
          name: dto.name,
          description: dto.description || null,
          trigger_after_days: dto.trigger_after_days,
          trigger_type: dto.trigger_type || 'AFTER_DAYS',
          is_mandatory: dto.is_mandatory ?? true,
          created_by: createdBy,
        },
      });

      if (dto.questions?.length) {
        for (const q of dto.questions) {
          const question = await tx.review_template_questions.create({
            data: {
              review_template_id: template.id,
              question: q.question,
              answer_type: q.answer_type,
              is_required: q.is_required ?? true,
              sequence_no: q.sequence_no,
              help_text: q.help_text || null,
              responding_program_task_id: q.responding_program_task_id || null,
            },
          });

          if (q.options?.length) {
            for (const opt of q.options) {
              await tx.review_template_question_options.create({
                data: {
                  review_template_question_id: question.id,
                  option_value: opt.option_value,
                  option_label: opt.option_label,
                  display_order: opt.display_order,
                },
              });
            }
          }
        }
      }

      await tx.audit_logs.create({
        data: {
          user_id: actor?.userId,
          username: actor?.username,
          action: 'CREATE_REVIEW_TEMPLATE',
          entity_type: 'REVIEW_TEMPLATE',
          entity_id: template.id,
          new_values: {
            code: template.code,
            name: template.name,
            questions_count: dto.questions?.length || 0,
          },
          ip_address: actor?.ip,
          user_agent: actor?.userAgent,
        },
      });

      return tx.review_templates.findUnique({
        where: { id: template.id },
        include: {
          review_template_questions: {
            include: {
              review_template_question_options: {
                orderBy: { display_order: 'asc' },
              },
            },
            orderBy: { sequence_no: 'asc' },
          },
        },
      });
    });
  }

  async updateReviewTemplate(
    id: string,
    dto: UpdateReviewTemplateDto,
    actor?: {
      userId?: string;
      username?: string;
      ip?: string;
      userAgent?: string;
    },
  ) {
    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.review_templates.findUnique({
        where: { id },
        include: {
          review_template_questions: {
            include: {
              _count: {
                select: {
                  employee_onboarding_review_answers: true,
                },
              },
            },
          },
        },
      });

      if (!existing) throw new NotFoundException('Review template not found');

      await tx.review_templates.update({
        where: { id },
        data: {
          ...(dto.code !== undefined && { code: dto.code }),
          ...(dto.name !== undefined && { name: dto.name }),
          ...(dto.description !== undefined && {
            description: dto.description || null,
          }),
          ...(dto.trigger_after_days !== undefined && {
            trigger_after_days: dto.trigger_after_days,
          }),
          ...(dto.trigger_type !== undefined && {
            trigger_type: dto.trigger_type,
          }),
          ...(dto.is_mandatory !== undefined && {
            is_mandatory: dto.is_mandatory,
          }),
          ...(dto.is_active !== undefined && {
            is_active: dto.is_active,
          }),
          updated_at: new Date(),
        },
      });

      if (dto.questions !== undefined) {
        const existingQuestionIds = existing.review_template_questions.map(
          (q: any) => q.id,
        );
        const newQuestionIds = dto.questions
          .map((q: any) => q.id)
          .filter(Boolean);

        const questionsToDelete = existing.review_template_questions.filter(
          (q: any) =>
            !newQuestionIds.includes(q.id) &&
            q._count.employee_onboarding_review_answers === 0,
        );

        for (const q of questionsToDelete) {
          await tx.review_template_questions.delete({
            where: { id: q.id },
          });
        }

        for (const q of dto.questions) {
          if (q.id && existingQuestionIds.includes(q.id)) {
            await tx.review_template_questions.update({
              where: { id: q.id },
              data: {
                question: q.question,
                answer_type: q.answer_type,
                is_required: q.is_required ?? true,
                sequence_no: q.sequence_no,
                help_text: q.help_text || null,
                responding_program_task_id:
                  q.responding_program_task_id || null,
              },
            });

            if (q.options?.length) {
              await tx.review_template_question_options.deleteMany({
                where: { review_template_question_id: q.id },
              });
              for (const opt of q.options) {
                await tx.review_template_question_options.create({
                  data: {
                    review_template_question_id: q.id,
                    option_value: opt.option_value,
                    option_label: opt.option_label,
                    display_order: opt.display_order,
                  },
                });
              }
            }
          } else {
            const question = await tx.review_template_questions.create({
              data: {
                review_template_id: id,
                question: q.question,
                answer_type: q.answer_type,
                is_required: q.is_required ?? true,
                sequence_no: q.sequence_no,
                help_text: q.help_text || null,
                responding_program_task_id:
                  q.responding_program_task_id || null,
              },
            });

            if (q.options?.length) {
              for (const opt of q.options) {
                await tx.review_template_question_options.create({
                  data: {
                    review_template_question_id: question.id,
                    option_value: opt.option_value,
                    option_label: opt.option_label,
                    display_order: opt.display_order,
                  },
                });
              }
            }
          }
        }
      }

      await this.auditService.log({
        userId: actor?.userId,
        username: actor?.username,
        action: 'UPDATE_REVIEW_TEMPLATE',
        entityType: 'REVIEW_TEMPLATE',
        entityId: id,
        oldValues: existing,
        newValues: dto,
        ipAddress: actor?.ip,
        userAgent: actor?.userAgent,
      });

      return tx.review_templates.findUnique({
        where: { id },
        include: {
          review_template_questions: {
            include: {
              review_template_question_options: {
                orderBy: { display_order: 'asc' },
              },
            },
            orderBy: { sequence_no: 'asc' },
          },
        },
      });
    });
  }

  // ==========================================
  // DROPDOWN OPTIONS
  // ==========================================
  async getDropdownOptions() {
    const [orgNodes, documentTypes, priorities, taskTypes, employees] =
      await Promise.all([
        this.prisma.organization_nodes.findMany({
          where: {
            is_active: true,
            code: {
              notIn: [
                'SUPER_ADMIN',
                'SYS_ADMIN',
                'SYSTEM_ADMINISTRATOR',
                'ADMIN',
              ],
            },
          },
          include: {
            organization_node_types: { select: { name: true } },
          },
          orderBy: [{ hierarchy_level: 'asc' }, { name: 'asc' }],
        }),
        this.prisma.document_types.findMany({
          where: { is_active: true },
          orderBy: { name: 'asc' },
        }),
        this.prisma.task_priorities.findMany({
          where: { is_active: true },
          orderBy: { display_order: 'asc' },
        }),
        this.prisma.onboarding_task_types.findMany({
          where: { is_active: true },
          include: {
            organization_nodes: {
              select: { id: true, name: true },
            },
            task_priorities: {
              select: { id: true, name: true, color: true },
            },
          },
          orderBy: { name: 'asc' },
        }),
        this.prisma.employees.findMany({
          where: { is_active: true },
          select: {
            id: true,
            full_name: true,
            employee_code: true,
          },
          orderBy: { full_name: 'asc' },
        }),
      ]);

    return {
      orgNodes,
      documentTypes,
      priorities,
      taskTypes,
      employees,
    };
  }
}
