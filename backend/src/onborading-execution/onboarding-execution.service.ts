import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { AssignOnboardingDto } from './dto/assign-onboarding.dto';
import { AdminTaskCompletionDto } from './dto/admin-task-completion.dto';
import { UsernameConfigDto } from './dto/username-config.dto';
import * as bcrypt from 'bcrypt';

const DEFAULT_USERNAME_PATTERNS = [
  {
    code: 'FIRST_DOT_LAST',
    label: 'firstname.lastname',
    pattern: '{firstName}.{lastName}',
    is_default: true,
  },
  {
    code: 'FIRST_DOT_MIDDLE',
    label: 'firstname.middlename',
    pattern: '{firstName}.{middleName}',
    is_default: false,
  },
  {
    code: 'FIRST_ONLY',
    label: 'firstname',
    pattern: '{firstName}',
    is_default: false,
  },
  {
    code: 'F_DOT_LAST',
    label: 'f.lastname',
    pattern: '{f}.{lastName}',
    is_default: false,
  },
  {
    code: 'FIRST_UNDER_LAST',
    label: 'firstname_lastname',
    pattern: '{firstName}_{lastName}',
    is_default: false,
  },
  {
    code: 'FIRST_LAST_NO_SEP',
    label: 'firstnamelastname',
    pattern: '{firstName}{lastName}',
    is_default: false,
  },
  {
    code: 'EMP_CODE',
    label: 'employee_code',
    pattern: '{employeeCode}',
    is_default: false,
  },
  {
    code: 'EMAIL_PREFIX',
    label: 'email (before @)',
    pattern: '{emailPrefix}',
    is_default: false,
  },
];

export interface UsernameSuggestionsResult {
  employee: {
    firstName: string;
    middleName: string | null;
    lastName: string;
    employeeCode: string;
    email: string | null;
  };
  suggestions: {
    code: string;
    label: string;
    username: string;
    is_default: boolean | undefined;
  }[];
  defaultUsername: string;
  defaultPatternCode: string | undefined;
}

@Injectable()
export class OnboardingExecutionService {
  private readonly logger = new Logger(OnboardingExecutionService.name);

  private usernameConfig: UsernameConfigDto = {
    patterns: DEFAULT_USERNAME_PATTERNS,
    default_pattern_code: 'FIRST_DOT_LAST',
  };

  private readonly ALLOW_IT_DEPARTMENT_ADMIN_ACCESS = true;
  private readonly IT_DEPARTMENT_PATTERNS = [
    'IT',
    'ICT',
    'INFORMATION_TECHNOLOGY',
    'TECH',
    'SYSTEMS',
  ];
  private readonly ADMIN_ROLE_PATTERNS = [
    'ADMIN',
    'ADMINISTRATOR',
    'SYSTEM_ADMIN',
    'SUPER_ADMIN',
    'SYSADMIN',
  ];

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {
    this.loadUsernameConfigFromDB();
  }

  private async loadUsernameConfigFromDB() {
    try {
      const configLog = await this.prisma.audit_logs.findFirst({
        where: {
          action: 'USERNAME_CONFIG_SAVED',
          entity_type: 'SYSTEM_CONFIG',
        },
        orderBy: { created_at: 'desc' },
      });
      if (configLog?.new_values) {
        const saved = configLog.new_values as any;
        if (saved.patterns && Array.isArray(saved.patterns)) {
          this.usernameConfig = saved;
          this.logger.log('Loaded username config from DB');
        }
      }
    } catch (err) {
      this.logger.warn(
        'Could not load username config from DB, using defaults',
      );
    }
  }

  async getUsernameConfig() {
    return this.usernameConfig;
  }

  async saveUsernameConfig(
    dto: UsernameConfigDto,
    actor?: { userId?: string; username?: string },
  ) {
    if (!dto.patterns || dto.patterns.length === 0) {
      throw new BadRequestException('At least one pattern is required');
    }

    const defaultPatterns = dto.patterns.filter((p) => p.is_default);
    if (defaultPatterns.length === 0 && dto.default_pattern_code) {
      const defaultP = dto.patterns.find(
        (p) => p.code === dto.default_pattern_code,
      );
      if (defaultP) defaultP.is_default = true;
    } else if (defaultPatterns.length === 0) {
      dto.patterns[0].is_default = true;
    } else if (defaultPatterns.length > 1) {
      dto.patterns.forEach((p, i) => {
        p.is_default = i === dto.patterns.findIndex((x) => x.is_default);
      });
    }

    const defaultPattern = dto.patterns.find((p) => p.is_default);
    dto.default_pattern_code = defaultPattern?.code || dto.patterns[0].code;

    this.usernameConfig = dto;

    await this.prisma.audit_logs.create({
      data: {
        user_id: actor?.userId,
        username: actor?.username,
        action: 'USERNAME_CONFIG_SAVED',
        entity_type: 'SYSTEM_CONFIG',
        entity_id: null,
        new_values: dto as any,
      },
    });

    this.logger.log(`Username config saved by ${actor?.username}`);
    return { success: true, config: dto };
  }

  async getUsernameSuggestions(
    employeeId: string,
  ): Promise<UsernameSuggestionsResult> {
    const employee = await this.prisma.employees.findUnique({
      where: { id: employeeId },
      select: {
        first_name: true,
        middle_name: true,
        last_name: true,
        employee_code: true,
        email: true,
      },
    });

    if (!employee) throw new NotFoundException('Employee not found');

    const firstName = (employee.first_name || '')
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '');
    const middleName = (employee.middle_name || '')
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '');
    const lastName = (employee.last_name || '')
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '');
    const employeeCode = (employee.employee_code || '')
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '');
    const emailPrefix = employee.email
      ? employee.email
          .split('@')[0]
          .toLowerCase()
          .replace(/[^a-z0-9._-]/g, '')
      : '';

    const suggestions = this.usernameConfig.patterns
      .map((pattern) => {
        let username = pattern.pattern
          .replace('{firstName}', firstName)
          .replace('{middleName}', middleName)
          .replace('{lastName}', lastName)
          .replace('{f}', firstName.charAt(0))
          .replace('{m}', middleName.charAt(0))
          .replace('{l}', lastName.charAt(0))
          .replace('{employeeCode}', employeeCode)
          .replace('{emailPrefix}', emailPrefix);

        username = username
          .replace(/\.+/g, '.')
          .replace(/_+/g, '_')
          .replace(/^[._]+|[._]+$/g, '');

        return {
          code: pattern.code,
          label: pattern.label,
          username: username || firstName || employeeCode || 'user',
          is_default: pattern.is_default,
        };
      })
      .filter((s) => s.username && s.username.length >= 2);

    const defaultSuggestion = suggestions.find((s) => s.is_default);

    return {
      employee: {
        firstName: employee.first_name,
        middleName: employee.middle_name,
        lastName: employee.last_name,
        employeeCode: employee.employee_code,
        email: employee.email,
      },
      suggestions,
      defaultUsername:
        defaultSuggestion?.username ||
        suggestions[0]?.username ||
        firstName ||
        employeeCode,
      defaultPatternCode: this.usernameConfig.default_pattern_code,
    };
  }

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

  private addDays(date: Date, days: number): Date {
    const result = new Date(date);
    result.setDate(result.getDate() + days);
    return result;
  }

  private formatDate(date: Date): string {
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }

  private matchesPattern(
    value: string | null | undefined,
    patterns: string[],
  ): boolean {
    if (!value) return false;
    const upperValue = value.toUpperCase();
    return patterns.some(
      (pattern) =>
        upperValue === pattern.toUpperCase() ||
        upperValue.includes(pattern.toUpperCase()),
    );
  }

  private async isUserAdminOrIT(userId: string): Promise<{
    isAdmin: boolean;
    isITDepartment: boolean;
    hasAdminAccess: boolean;
    hasManageUsersPermission: boolean;
    roleCode?: string;
    roleName?: string;
    departmentCode?: string;
    departmentName?: string;
  }> {
    const user = await this.prisma.users.findUnique({
      where: { id: userId },
      include: {
        roles: {
          select: {
            code: true,
            name: true,
            role_permissions: {
              include: { permissions: { select: { code: true } } },
            },
          },
        },
        employees: {
          include: {
            organization_nodes: { select: { code: true, name: true } },
          },
        },
      },
    });

    if (!user) {
      return {
        isAdmin: false,
        isITDepartment: false,
        hasAdminAccess: false,
        hasManageUsersPermission: false,
      };
    }

    const roleCode = user.roles?.code || '';
    const roleName = user.roles?.name || '';
    const isAdmin =
      this.matchesPattern(roleCode, this.ADMIN_ROLE_PATTERNS) ||
      this.matchesPattern(roleName, this.ADMIN_ROLE_PATTERNS);

    const permissions =
      user.roles?.role_permissions?.map((rp) => rp.permissions?.code) || [];
    const hasManageUsersPermission =
      permissions.includes('MANAGE_USERS') ||
      permissions.includes('ADMIN') ||
      permissions.includes('MANAGE_ONBOARDING');

    const departmentCode = user.employees?.organization_nodes?.code || '';
    const departmentName = user.employees?.organization_nodes?.name || '';
    const isITDepartment =
      this.matchesPattern(departmentCode, this.IT_DEPARTMENT_PATTERNS) ||
      this.matchesPattern(departmentName, this.IT_DEPARTMENT_PATTERNS);

    const hasAdminAccess =
      isAdmin ||
      hasManageUsersPermission ||
      (isITDepartment && this.ALLOW_IT_DEPARTMENT_ADMIN_ACCESS);

    return {
      isAdmin,
      isITDepartment,
      hasAdminAccess,
      hasManageUsersPermission,
      roleCode: user.roles?.code ?? undefined,
      roleName: user.roles?.name ?? undefined,
      departmentCode: user.employees?.organization_nodes?.code ?? undefined,
      departmentName: user.employees?.organization_nodes?.name ?? undefined,
    };
  }

  async checkIfAdminTask(taskId: string, userId: string) {
    const task = await this.prisma.employee_onboarding_tasks.findUnique({
      where: { id: taskId },
      include: {
        onboarding_program_tasks: {
          include: {
            onboarding_task_types: {
              select: { code: true, name: true, owner_node_id: true },
            },
          },
        },
        organization_nodes: { select: { id: true, code: true, name: true } },
        employee_onboarding: {
          include: {
            employees_employee_onboarding_employee_idToemployees: {
              select: {
                id: true,
                full_name: true,
                employee_code: true,
                email: true,
                first_name: true,
                middle_name: true,
                last_name: true,
              },
            },
          },
        },
      },
    });

    if (!task) throw new NotFoundException('Task not found');

    const userAccess = await this.isUserAdminOrIT(userId);
    const employee =
      task.employee_onboarding
        ?.employees_employee_onboarding_employee_idToemployees;

    let existingUser: { id: string; username: string; role_id: string } | null =
      null;
    if (employee?.id) {
      existingUser = await this.prisma.users.findUnique({
        where: { employee_id: employee.id },
        select: { id: true, username: true, role_id: true },
      });
    }

    const canPerformAdminAction = userAccess.hasAdminAccess && !existingUser;

    let usernameSuggestions: UsernameSuggestionsResult | null = null;
    if (employee?.id && canPerformAdminAction) {
      try {
        usernameSuggestions = await this.getUsernameSuggestions(employee.id);
      } catch {}
    }

    return {
      taskId,
      taskTypeCode: task.onboarding_program_tasks?.onboarding_task_types?.code,
      taskTypeName: task.onboarding_program_tasks?.onboarding_task_types?.name,
      ownerNodeId: task.organization_nodes?.id,
      ownerNodeCode: task.organization_nodes?.code,
      ownerNodeName: task.organization_nodes?.name,
      userAccess,
      canPerformAdminAction,
      employee: employee
        ? {
            id: employee.id,
            fullName: employee.full_name,
            firstName: employee.first_name,
            middleName: employee.middle_name,
            lastName: employee.last_name,
            employeeCode: employee.employee_code,
            email: employee.email,
          }
        : null,
      usernameSuggestions,
      existingUser: existingUser
        ? {
            id: existingUser.id,
            username: existingUser.username,
            hasAccount: true,
          }
        : { hasAccount: false },
      config: {
        allowITDepartmentAdminAccess: this.ALLOW_IT_DEPARTMENT_ADMIN_ACCESS,
      },
    };
  }

  async getAvailableRoles() {
    return this.prisma.roles.findMany({
      where: { is_active: true },
      select: {
        id: true,
        name: true,
        code: true,
        description: true,
        is_system_role: true,
      },
      orderBy: { name: 'asc' },
    });
  }

  async adminCompleteTask(
    taskId: string,
    dto: AdminTaskCompletionDto,
    actor?: { userId?: string; username?: string },
  ) {
    const task = await this.prisma.employee_onboarding_tasks.findUnique({
      where: { id: taskId },
      include: {
        employee_onboarding: {
          include: {
            employees_employee_onboarding_employee_idToemployees: {
              select: {
                id: true,
                full_name: true,
                employee_code: true,
                email: true,
              },
            },
            onboarding_programs: { select: { name: true } },
          },
        },
        onboarding_program_tasks: {
          include: {
            onboarding_task_types: {
              select: { name: true, code: true, owner_node_id: true },
            },
          },
        },
      },
    });

    if (!task) throw new NotFoundException('Onboarding task not found');

    if (actor?.userId) {
      const check = await this.checkIfAdminTask(taskId, actor.userId);
      if (!check.userAccess.hasAdminAccess) {
        throw new ForbiddenException(
          'You do not have permission to perform admin actions.',
        );
      }
      if (check.existingUser?.hasAccount) {
        throw new ConflictException(
          `Employee already has a user account with username: ${check.existingUser.username}`,
        );
      }
    }

    const existingUsername = await this.prisma.users.findUnique({
      where: { username: dto.username },
    });
    if (existingUsername)
      throw new ConflictException(
        `Username "${dto.username}" is already taken`,
      );

    const role = await this.prisma.roles.findUnique({
      where: { id: dto.role_id },
      select: { id: true, name: true, code: true, is_active: true },
    });
    if (!role) throw new NotFoundException('Role not found');
    if (!role.is_active)
      throw new BadRequestException('Selected role is not active');

    const employee =
      task.employee_onboarding
        ?.employees_employee_onboarding_employee_idToemployees;
    if (!employee)
      throw new BadRequestException('Employee not found for this onboarding');

    const actorEmployeeId = await this.resolveActorEmployeeId(actor?.userId);
    const now = new Date();
    const tempPassword = this.generateTempPassword();
    const passwordHash = await bcrypt.hash(tempPassword, 10);

    return this.prisma.$transaction(async (tx) => {
      const newUser = await tx.users.create({
        data: {
          employee_id: employee.id,
          username: dto.username,
          password_hash: passwordHash,
          role_id: dto.role_id,
          must_change_password: true,
          is_active: true,
          is_email_verified: false,
          login_attempt_count: 0,
          is_locked: false,
        },
      });

      const updatedTask = await tx.employee_onboarding_tasks.update({
        where: { id: taskId },
        data: {
          status: 'COMPLETED',
          completion_percentage: 100,
          completion_remarks:
            dto.remarks ||
            `User account created: ${dto.username}, Role: ${role.name}`,
          completed_date: now,
          completed_by: actorEmployeeId,
          is_blocked: false,
          updated_at: now,
        },
      });

      await this.handleTaskCompletionTx(tx, task, now);

      await tx.notifications.create({
        data: {
          recipient_id: newUser.id,
          recipient_type: 'USER',
          title: 'Your System Account Has Been Created',
          message: `Welcome! Your username is "${dto.username}". Please log in and change your password. You have been assigned the "${role.name}" role.`,
          type: 'SUCCESS',
          link: '/auth/login',
          entity_type: 'USER',
          entity_id: newUser.id,
        },
      });

      const onboarding = task.employee_onboarding;
      if (onboarding?.coordinator_employee_id) {
        const cu = await tx.users.findFirst({
          where: {
            employee_id: onboarding.coordinator_employee_id,
            is_active: true,
          },
          select: { id: true },
        });
        if (cu) {
          await tx.notifications.create({
            data: {
              recipient_id: cu.id,
              recipient_type: 'USER',
              title: `User Account Created: ${employee.full_name}`,
              message: `System account created for ${employee.full_name}. Username: ${dto.username}, Role: ${role.name}`,
              type: 'SUCCESS',
              link: '/dashboard/notification-center',
              entity_type: 'EMPLOYEE_ONBOARDING',
              entity_id: onboarding.id,
            },
          });
        }
      }

      await tx.audit_logs.create({
        data: {
          user_id: actor?.userId,
          username: actor?.username,
          action: 'ADMIN_CREATE_USER_ACCOUNT',
          entity_type: 'USER',
          entity_id: newUser.id,
          new_values: {
            employee_id: employee.id,
            employee_name: employee.full_name,
            username: dto.username,
            role_id: dto.role_id,
            role_name: role.name,
            task_id: taskId,
          },
        },
      });

      return {
        success: true,
        task: updatedTask,
        user: {
          id: newUser.id,
          username: newUser.username,
          employee_id: newUser.employee_id,
          role,
          must_change_password: true,
        },
        message: `User account created successfully for ${employee.full_name}`,
      };
    });
  }

  private generateTempPassword(): string {
    const chars =
      'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%';
    let password = '';
    for (let i = 0; i < 12; i++) {
      password += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return password;
  }

  private async handleTaskCompletionTx(tx: any, task: any, now: Date) {
    const programTaskId = task.onboarding_program_task_id;
    const dependents = await tx.onboarding_program_task_dependencies.findMany({
      where: { depends_on_program_task_id: programTaskId },
      select: { onboarding_program_task_id: true },
    });

    if (dependents.length > 0) {
      const depPtIds = dependents.map((d: any) => d.onboarding_program_task_id);
      const blockedTasks = await tx.employee_onboarding_tasks.findMany({
        where: {
          employee_onboarding_id: task.employee_onboarding_id,
          onboarding_program_task_id: { in: depPtIds },
          is_blocked: true,
        },
      });

      for (const bt of blockedTasks) {
        const allDeps = await tx.onboarding_program_task_dependencies.findMany({
          where: { onboarding_program_task_id: bt.onboarding_program_task_id },
          select: { depends_on_program_task_id: true },
        });
        const done = await tx.employee_onboarding_tasks.count({
          where: {
            employee_onboarding_id: task.employee_onboarding_id,
            onboarding_program_task_id: {
              in: allDeps.map((d: any) => d.depends_on_program_task_id),
            },
            status: 'COMPLETED',
          },
        });

        if (done === allDeps.length) {
          await tx.employee_onboarding_tasks.update({
            where: { id: bt.id },
            data: { is_blocked: false, updated_at: now },
          });
        }
      }
    }

    const allTasks = await tx.employee_onboarding_tasks.findMany({
      where: { employee_onboarding_id: task.employee_onboarding_id },
      select: { status: true },
    });
    const allDone = allTasks.every(
      (t: any) => t.status === 'COMPLETED' || t.status === 'SKIPPED',
    );

    if (allDone) {
      await tx.employee_onboarding.update({
        where: { id: task.employee_onboarding_id },
        data: {
          status: 'COMPLETED',
          actual_completion_date: now,
          updated_at: now,
        },
      });
    }
  }

  async getTaskStatuses() {
    return this.prisma.task_statuses.findMany({
      where: { is_active: true },
      orderBy: { display_order: 'asc' },
    });
  }

  async checkOverdueTasks() {
    const now = new Date();
    now.setHours(0, 0, 0, 0);

    const overdueTasks = await this.prisma.employee_onboarding_tasks.findMany({
      where: {
        due_date: { lt: now },
        status: { notIn: ['COMPLETED', 'SKIPPED'] },
        employee_onboarding: { status: { in: ['IN_PROGRESS', 'DRAFT'] } },
      },
      include: {
        employee_onboarding: {
          select: {
            id: true,
            employees_employee_onboarding_employee_idToemployees: {
              select: { full_name: true, employee_code: true },
            },
          },
        },
        onboarding_program_tasks: {
          include: { onboarding_task_types: { select: { name: true } } },
        },
      },
    });

    return {
      overdue_count: overdueTasks.length,
      tasks: overdueTasks.map((task) => ({
        id: task.id,
        task_name:
          task.onboarding_program_tasks?.onboarding_task_types?.name || 'Task',
        employee_name:
          task.employee_onboarding
            ?.employees_employee_onboarding_employee_idToemployees?.full_name ||
          '—',
        status: task.status,
        due_date: task.due_date,
        days_overdue: Math.floor(
          (now.getTime() - new Date(task.due_date!).getTime()) /
            (1000 * 60 * 60 * 24),
        ),
      })),
    };
  }

  async debugMyTasks(userId: string) {
    const employeeId = await this.resolveActorEmployeeId(userId);
    if (!employeeId)
      return { error: 'No employee found for this user', userId };

    const employee = await this.prisma.employees.findUnique({
      where: { id: employeeId },
      select: {
        id: true,
        full_name: true,
        organization_node_id: true,
        organization_nodes: { select: { id: true, name: true } },
      },
    });

    const nodeRoles = await this.prisma.organization_node_roles.findMany({
      where: { employee_id: employeeId, is_active: true },
      include: { organization_nodes: { select: { id: true, name: true } } },
    });

    const directNodeIds = [
      ...(employee?.organization_node_id
        ? [employee.organization_node_id]
        : []),
      ...nodeRoles.map((r) => r.organization_node_id),
    ];
    const uniqueNodeIds = [...new Set(directNodeIds)];

    const allActiveTasks = await this.prisma.employee_onboarding_tasks.findMany(
      {
        where: {
          employee_onboarding: { status: { in: ['IN_PROGRESS', 'DRAFT'] } },
        },
        select: {
          id: true,
          owner_node_id: true,
          assigned_employee_id: true,
          status: true,
          organization_nodes: { select: { id: true, name: true } },
          onboarding_program_tasks: {
            select: {
              onboarding_task_types: {
                select: { name: true, owner_node_id: true },
              },
            },
          },
          employee_onboarding: {
            select: {
              employee_id: true,
              employees_employee_onboarding_employee_idToemployees: {
                select: { full_name: true },
              },
            },
          },
        },
      },
    );

    const adminAccess = await this.isUserAdminOrIT(userId);

    return {
      user_id: userId,
      employee: {
        id: employeeId,
        full_name: employee?.full_name,
        organization_node_id: employee?.organization_node_id,
        organization_node_name: employee?.organization_nodes?.name,
      },
      admin_access: adminAccess,
      organization_node_roles: nodeRoles.map((r) => ({
        node_id: r.organization_node_id,
        node_name: r.organization_nodes?.name,
      })),
      all_my_node_ids: uniqueNodeIds,
      total_active_tasks_in_system: allActiveTasks.length,
      tasks_analysis: allActiveTasks.map((t) => {
        const matchesByNode = uniqueNodeIds.includes(t.owner_node_id);
        const matchesByAssignment = t.assigned_employee_id === employeeId;
        return {
          task_id: t.id,
          task_name: t.onboarding_program_tasks?.onboarding_task_types?.name,
          owner_node_id: t.owner_node_id,
          owner_node_name: t.organization_nodes?.name,
          status: t.status,
          matches_by_node: matchesByNode,
          matches_by_assignment: matchesByAssignment,
          will_show: matchesByNode || matchesByAssignment,
        };
      }),
    };
  }

  async getMyOnboardingTasks(userId: string) {
    const employeeId = await this.resolveActorEmployeeId(userId);
    if (!employeeId) return [];

    const employee = await this.prisma.employees.findUnique({
      where: { id: employeeId },
      select: { organization_node_id: true },
    });
    const nodeRoles = await this.prisma.organization_node_roles.findMany({
      where: { employee_id: employeeId, is_active: true },
      select: { organization_node_id: true },
    });

    const myNodeIds = [
      ...new Set([
        ...(employee?.organization_node_id
          ? [employee.organization_node_id]
          : []),
        ...nodeRoles.map((r) => r.organization_node_id),
      ]),
    ];

    const allActiveTasks = await this.prisma.employee_onboarding_tasks.findMany(
      {
        where: {
          employee_onboarding: { status: { in: ['IN_PROGRESS', 'DRAFT'] } },
        },
        include: {
          employee_onboarding: {
            include: {
              employees_employee_onboarding_employee_idToemployees: {
                select: {
                  id: true,
                  full_name: true,
                  employee_code: true,
                  profile_image_url: true,
                },
              },
              onboarding_programs: {
                select: { id: true, name: true, code: true },
              },
            },
          },
          onboarding_program_tasks: {
            include: {
              onboarding_task_types: {
                include: {
                  organization_nodes: {
                    select: { id: true, name: true, code: true },
                  },
                  task_priorities: {
                    select: { id: true, name: true, code: true, color: true },
                  },
                },
              },
            },
          },
          organization_nodes: { select: { id: true, name: true, code: true } },
          employees_employee_onboarding_tasks_assigned_employee_idToemployees: {
            select: { id: true, full_name: true },
          },
        },
        orderBy: [
          { status: 'asc' },
          { is_blocked: 'asc' },
          { due_date: 'asc' },
        ],
      },
    );

    return allActiveTasks.filter(
      (task) =>
        task.assigned_employee_id === employeeId ||
        myNodeIds.includes(task.owner_node_id),
    );
  }

  async updateTaskStatus(
    taskId: string,
    statusCode: string,
    completionPercentage: number,
    remarks?: string,
    actor?: { userId?: string; username?: string },
  ) {
    const task = await this.prisma.employee_onboarding_tasks.findUnique({
      where: { id: taskId },
      include: {
        employee_onboarding: {
          include: {
            employees_employee_onboarding_employee_idToemployees: {
              select: { full_name: true, employee_code: true },
            },
            onboarding_programs: { select: { name: true } },
          },
        },
        onboarding_program_tasks: {
          include: {
            onboarding_task_types: {
              select: { name: true, code: true, owner_node_id: true },
            },
          },
        },
      },
    });

    if (!task) throw new NotFoundException('Onboarding task not found');

    const validStatus = await this.prisma.task_statuses.findFirst({
      where: { code: statusCode, is_active: true },
    });
    if (!validStatus) {
      const all = await this.prisma.task_statuses.findMany({
        where: { is_active: true },
        select: { code: true },
      });
      throw new BadRequestException(
        `Invalid status: ${statusCode}. Valid: ${all.map((s) => s.code).join(', ')}`,
      );
    }

    const actorEmployeeId = await this.resolveActorEmployeeId(actor?.userId);
    const now = new Date();
    const isCompleted = statusCode === 'COMPLETED';
    const pct = isCompleted
      ? 100
      : Math.min(Math.max(completionPercentage, 0), 99);
    const oldStatus = task.status;

    const updated = await this.prisma.employee_onboarding_tasks.update({
      where: { id: taskId },
      data: {
        status: statusCode,
        completion_percentage: pct,
        completion_remarks: remarks || null,
        ...(statusCode === 'IN_PROGRESS' && !task.actual_start_date
          ? { actual_start_date: now }
          : {}),
        ...(isCompleted
          ? {
              completed_date: now,
              completed_by: actorEmployeeId,
              is_blocked: false,
            }
          : {}),
        updated_at: now,
      },
    });

    if (isCompleted) await this.handleTaskCompletion(task, now);

    const onboarding = task.employee_onboarding;
    if (onboarding?.coordinator_employee_id) {
      const allDone = isCompleted
        ? await this.isAllTasksDone(task.employee_onboarding_id)
        : false;
      if (!allDone) {
        const empName =
          onboarding.employees_employee_onboarding_employee_idToemployees
            ?.full_name || 'Employee';
        const taskName =
          task.onboarding_program_tasks?.onboarding_task_types?.name || 'Task';
        await this.notifyEmployee(
          onboarding.coordinator_employee_id,
          `Task ${isCompleted ? 'Completed' : 'Updated'}: ${taskName}`,
          `${taskName} for ${empName} — ${isCompleted ? 'completed' : `${oldStatus} → ${statusCode} (${pct}%)`}`,
          isCompleted ? 'SUCCESS' : 'INFO',
          task.employee_onboarding_id,
        );
      }
    }

    await this.auditService.log({
      userId: actor?.userId,
      username: actor?.username,
      action: 'UPDATE_TASK_STATUS',
      entityType: 'EMPLOYEE_ONBOARDING_TASK',
      entityId: taskId,
      oldValues: {
        status: oldStatus,
        completion_percentage: task.completion_percentage,
      },
      newValues: { status: statusCode, completion_percentage: pct, remarks },
    });

    return updated;
  }

  private async handleTaskCompletion(task: any, now: Date) {
    const programTaskId = task.onboarding_program_task_id;
    const dependents =
      await this.prisma.onboarding_program_task_dependencies.findMany({
        where: { depends_on_program_task_id: programTaskId },
        select: { onboarding_program_task_id: true },
      });

    if (dependents.length > 0) {
      const depPtIds = dependents.map((d) => d.onboarding_program_task_id);
      const blockedTasks = await this.prisma.employee_onboarding_tasks.findMany(
        {
          where: {
            employee_onboarding_id: task.employee_onboarding_id,
            onboarding_program_task_id: { in: depPtIds },
            is_blocked: true,
          },
          include: {
            onboarding_program_tasks: {
              include: {
                onboarding_task_types: {
                  select: { name: true, owner_node_id: true },
                },
              },
            },
          },
        },
      );

      for (const bt of blockedTasks) {
        const allDeps =
          await this.prisma.onboarding_program_task_dependencies.findMany({
            where: {
              onboarding_program_task_id: bt.onboarding_program_task_id,
            },
            select: { depends_on_program_task_id: true },
          });
        const done = await this.prisma.employee_onboarding_tasks.count({
          where: {
            employee_onboarding_id: task.employee_onboarding_id,
            onboarding_program_task_id: {
              in: allDeps.map((d) => d.depends_on_program_task_id),
            },
            status: 'COMPLETED',
          },
        });

        if (done === allDeps.length) {
          await this.prisma.employee_onboarding_tasks.update({
            where: { id: bt.id },
            data: { is_blocked: false, updated_at: now },
          });
          const ownerNodeId =
            bt.onboarding_program_tasks?.onboarding_task_types?.owner_node_id;
          if (ownerNodeId) {
            const empName =
              task.employee_onboarding
                ?.employees_employee_onboarding_employee_idToemployees
                ?.full_name || 'Employee';
            await this.notifyNodeEmployees(
              ownerNodeId,
              `Task Unblocked: ${bt.onboarding_program_tasks?.onboarding_task_types?.name || 'Task'}`,
              `"${bt.onboarding_program_tasks?.onboarding_task_types?.name}" for ${empName} is now unblocked.`,
              'ACTION',
              task.employee_onboarding_id,
            );
          }
        }
      }
    }

    const allDone = await this.isAllTasksDone(task.employee_onboarding_id);
    if (allDone) {
      await this.prisma.employee_onboarding.update({
        where: { id: task.employee_onboarding_id },
        data: {
          status: 'COMPLETED',
          actual_completion_date: now,
          updated_at: now,
        },
      });
      if (task.employee_onboarding?.coordinator_employee_id) {
        const empName =
          task.employee_onboarding
            ?.employees_employee_onboarding_employee_idToemployees?.full_name ||
          'Employee';
        await this.notifyEmployee(
          task.employee_onboarding.coordinator_employee_id,
          `Onboarding Complete: ${empName}`,
          `All tasks for ${empName}'s onboarding have been completed!`,
          'SUCCESS',
          task.employee_onboarding_id,
        );
      }
    }
  }

  private async notifyEmployee(
    employeeId: string,
    title: string,
    message: string,
    type: string,
    entityId: string,
  ) {
    const u = await this.prisma.users.findFirst({
      where: { employee_id: employeeId, is_active: true },
      select: { id: true },
    });
    if (!u) return;
    await this.prisma.notifications.create({
      data: {
        recipient_id: u.id,
        recipient_type: 'USER',
        title,
        message,
        type,
        link: '/dashboard/notification-center',
        entity_type: 'EMPLOYEE_ONBOARDING',
        entity_id: entityId,
      },
    });
  }

  private async notifyNodeEmployees(
    nodeId: string,
    title: string,
    message: string,
    type: string,
    entityId: string,
  ) {
    const roleEmps = await this.prisma.organization_node_roles.findMany({
      where: {
        organization_node_id: nodeId,
        is_active: true,
        employees: { is_active: true },
      },
      select: { employee_id: true },
    });
    const directEmps = await this.prisma.employees.findMany({
      where: { organization_node_id: nodeId, is_active: true },
      select: { id: true },
    });
    const allIds = [
      ...new Set([
        ...roleEmps.map((r) => r.employee_id),
        ...directEmps.map((e) => e.id),
      ]),
    ];
    for (const id of allIds)
      await this.notifyEmployee(id, title, message, type, entityId);
  }

  private async isAllTasksDone(onboardingId: string): Promise<boolean> {
    const tasks = await this.prisma.employee_onboarding_tasks.findMany({
      where: { employee_onboarding_id: onboardingId },
      select: { status: true },
    });
    return tasks.every(
      (t) => t.status === 'COMPLETED' || t.status === 'SKIPPED',
    );
  }

  async assignOnboarding(
    dto: AssignOnboardingDto,
    actor?: { userId?: string; username?: string },
  ) {
    const employee = await this.prisma.employees.findUnique({
      where: { id: dto.employee_id },
      select: {
        id: true,
        full_name: true,
        employee_code: true,
        hire_date: true,
        organization_node_id: true,
        is_active: true,
      },
    });
    if (!employee) throw new NotFoundException('Employee not found');
    if (!employee.is_active)
      throw new BadRequestException('Employee is not active');

    const existing = await this.prisma.employee_onboarding.findFirst({
      where: {
        employee_id: dto.employee_id,
        status: { notIn: ['COMPLETED', 'CANCELLED'] },
      },
    });
    if (existing)
      throw new ConflictException('Employee already has an active onboarding');

    const program = await this.prisma.onboarding_programs.findUnique({
      where: { id: dto.onboarding_program_id },
      include: {
        onboarding_program_tasks: {
          include: {
            onboarding_task_types: {
              include: {
                organization_nodes: { select: { id: true, name: true } },
                task_priorities: {
                  select: { id: true, name: true, code: true, color: true },
                },
              },
            },
            onboarding_program_task_dependencies_onboarding_program_task_dependencies_onboarding_program_task_idToonboarding_program_tasks:
              {
                select: {
                  depends_on_program_task_id: true,
                  dependency_type: true,
                },
              },
          },
          orderBy: { sequence_no: 'asc' },
        },
        onboarding_program_document_requirements: {
          include: { document_types: true },
        },
      },
    });
    if (!program) throw new NotFoundException('Program not found');
    if (!program.is_active)
      throw new BadRequestException('Program is not active');

    const createdBy = await this.resolveActorEmployeeId(actor?.userId);
    const startDate = dto.start_date
      ? new Date(dto.start_date)
      : new Date(employee.hire_date);
    const targetCompletion = this.addDays(startDate, program.duration_days);
    const coordinatorId =
      dto.coordinator_employee_id ||
      program.onboarding_coordinator_employee_id ||
      createdBy;

    return this.prisma.$transaction(async (tx) => {
      const onboarding = await tx.employee_onboarding.create({
        data: {
          employee_id: dto.employee_id,
          onboarding_program_id: dto.onboarding_program_id,
          status: 'IN_PROGRESS',
          start_date: startDate,
          target_completion_date: targetCompletion,
          coordinator_employee_id: coordinatorId,
          created_by: createdBy,
        },
      });

      for (const pt of program.onboarding_program_tasks) {
        const dueAfter = pt.due_after_days || program.duration_days;
        const dueDate = this.addDays(startDate, dueAfter);
        const tt = pt.onboarding_task_types;
        const deps =
          pt.onboarding_program_task_dependencies_onboarding_program_task_dependencies_onboarding_program_task_idToonboarding_program_tasks ||
          [];
        const isBlocked = deps.length > 0;
        const ownerNodeId = tt?.owner_node_id || employee.organization_node_id;

        await tx.employee_onboarding_tasks.create({
          data: {
            employee_onboarding_id: onboarding.id,
            onboarding_program_task_id: pt.id,
            owner_node_id: ownerNodeId,
            status: 'NOT_STARTED',
            is_blocked: isBlocked,
            planned_start_date: this.addDays(
              startDate,
              Math.max(0, dueAfter - (tt?.default_due_days || 1)),
            ),
            due_date: dueDate,
            completion_percentage: 0,
          },
        });
      }

      for (const docReq of program.onboarding_program_document_requirements) {
        await tx.employee_onboarding_documents.create({
          data: {
            employee_onboarding_id: onboarding.id,
            onboarding_program_document_requirement_id: docReq.id,
            status: 'PENDING',
          },
        });
      }

      await tx.audit_logs.create({
        data: {
          user_id: actor?.userId,
          username: actor?.username,
          action: 'ASSIGN_ONBOARDING',
          entity_type: 'EMPLOYEE_ONBOARDING',
          entity_id: onboarding.id,
          new_values: {
            employee_name: employee.full_name,
            program_name: program.name,
            tasks: program.onboarding_program_tasks.length,
          },
        },
      });

      return tx.employee_onboarding.findUnique({
        where: { id: onboarding.id },
        include: {
          employees_employee_onboarding_employee_idToemployees: {
            select: {
              id: true,
              full_name: true,
              employee_code: true,
              email: true,
              hire_date: true,
            },
          },
          onboarding_programs: {
            select: {
              id: true,
              code: true,
              name: true,
              duration_days: true,
              version_no: true,
            },
          },
          employee_onboarding_tasks: {
            include: {
              onboarding_program_tasks: {
                include: { onboarding_task_types: true },
              },
            },
          },
        },
      });
    });
  }

  async findAllOnboardings(filters?: { status?: string; search?: string }) {
    const where: any = {};
    if (filters?.status && filters.status !== 'ALL')
      where.status = filters.status;
    if (filters?.search) {
      const matchingEmps = await this.prisma.employees.findMany({
        where: {
          OR: [
            { full_name: { contains: filters.search, mode: 'insensitive' } },
            {
              employee_code: { contains: filters.search, mode: 'insensitive' },
            },
          ],
        },
        select: { id: true },
      });
      where.employee_id = { in: matchingEmps.map((e) => e.id) };
    }

    const onboardings = await this.prisma.employee_onboarding.findMany({
      where,
      include: {
        employees_employee_onboarding_employee_idToemployees: {
          select: {
            id: true,
            full_name: true,
            employee_code: true,
            email: true,
            hire_date: true,
            profile_image_url: true,
          },
        },
        onboarding_programs: {
          select: {
            id: true,
            code: true,
            name: true,
            duration_days: true,
            version_no: true,
          },
        },
        employees_employee_onboarding_coordinator_employee_idToemployees: {
          select: { id: true, full_name: true, employee_code: true },
        },
        employee_onboarding_tasks: {
          select: {
            id: true,
            status: true,
            completion_percentage: true,
            is_blocked: true,
          },
        },
        employee_onboarding_documents: { select: { id: true, status: true } },
        employee_onboarding_reviews: { select: { id: true, status: true } },
      },
      orderBy: { created_at: 'desc' },
    });

    return onboardings.map((ob) => {
      const tasks = ob.employee_onboarding_tasks || [];
      const completed = tasks.filter((t) => t.status === 'COMPLETED').length;
      const pct =
        tasks.length > 0
          ? Math.round(
              tasks.reduce(
                (s, t) => s + Number(t.completion_percentage || 0),
                0,
              ) / tasks.length,
            )
          : 0;
      return {
        ...ob,
        progress: {
          overall_percentage: pct,
          tasks: {
            total: tasks.length,
            completed,
            blocked: tasks.filter((t) => t.is_blocked).length,
            in_progress: tasks.filter((t) => t.status === 'IN_PROGRESS').length,
          },
          documents: {
            total: ob.employee_onboarding_documents?.length || 0,
            completed: (ob.employee_onboarding_documents || []).filter((d) =>
              ['VERIFIED', 'APPROVED', 'SUBMITTED'].includes(d.status),
            ).length,
          },
          reviews: {
            total: ob.employee_onboarding_reviews?.length || 0,
            completed: (ob.employee_onboarding_reviews || []).filter(
              (r) => r.status === 'COMPLETED',
            ).length,
          },
        },
      };
    });
  }

  async findOneOnboarding(id: string) {
    const ob = await this.prisma.employee_onboarding.findUnique({
      where: { id },
      include: {
        employees_employee_onboarding_employee_idToemployees: {
          select: {
            id: true,
            full_name: true,
            employee_code: true,
            email: true,
            hire_date: true,
            profile_image_url: true,
            phone_number: true,
            positions: { select: { title: true } },
            organization_nodes: { select: { name: true } },
          },
        },
        onboarding_programs: {
          select: {
            id: true,
            code: true,
            name: true,
            duration_days: true,
            version_no: true,
          },
        },
        employees_employee_onboarding_coordinator_employee_idToemployees: {
          select: { id: true, full_name: true, employee_code: true },
        },
        employee_onboarding_tasks: {
          include: {
            onboarding_program_tasks: {
              include: {
                onboarding_task_types: {
                  include: {
                    organization_nodes: { select: { id: true, name: true } },
                    task_priorities: {
                      select: { id: true, name: true, color: true },
                    },
                  },
                },
              },
            },
            organization_nodes: { select: { id: true, name: true } },
            employees_employee_onboarding_tasks_assigned_employee_idToemployees:
              { select: { id: true, full_name: true } },
          },
          orderBy: { planned_start_date: 'asc' },
        },
        employee_onboarding_documents: {
          include: {
            onboarding_program_document_requirements: {
              include: { document_types: true },
            },
            employee_documents: true,
          },
        },
        employee_onboarding_reviews: {
          include: {
            review_templates: {
              include: {
                review_template_questions: { orderBy: { sequence_no: 'asc' } },
              },
            },
          },
        },
      },
    });
    if (!ob) throw new NotFoundException('Onboarding not found');
    const tasks = ob.employee_onboarding_tasks || [];
    return {
      ...ob,
      overall_progress:
        tasks.length > 0
          ? Math.round(
              tasks.reduce(
                (s, t) => s + Number(t.completion_percentage || 0),
                0,
              ) / tasks.length,
            )
          : 0,
    };
  }

  async getAvailablePrograms() {
    return this.prisma.onboarding_programs.findMany({
      where: { is_active: true },
      select: {
        id: true,
        code: true,
        name: true,
        version_no: true,
        duration_days: true,
        description: true,
        onboarding_program_tasks: { select: { id: true } },
        onboarding_program_document_requirements: { select: { id: true } },
      },
      orderBy: [{ code: 'asc' }, { version_no: 'desc' }],
    });
  }
}
