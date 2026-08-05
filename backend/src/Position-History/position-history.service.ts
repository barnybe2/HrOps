import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { CreatePositionHistoryDto } from './dto/create-position-history.dto';
import { UpdatePositionHistoryDto } from './dto/update-position-history.dto';
import { ChangeEmployeePositionDto } from './dto/change-employee-position.dto';

@Injectable()
export class PositionHistoryService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  // =========================
  // GET ALL POSITION HISTORY
  // =========================
  async findAll() {
    return this.prisma.employee_position_history.findMany({
      include: {
        employees_employee_position_history_employee_idToemployees: {
          select: {
            id: true,
            employee_code: true,
            first_name: true,
            last_name: true,
            full_name: true,
            email: true,
          },
        },
        positions: {
          select: {
            id: true,
            title: true,
            code: true,
          },
        },
        organization_nodes: {
          select: {
            id: true,
            name: true,
          },
        },
        employees_employee_position_history_approved_by_employee_idToemployees:
          {
            select: {
              id: true,
              full_name: true,
              employee_code: true,
            },
          },
      },
      orderBy: {
        created_at: 'desc',
      },
    });
  }

  // =========================
  // GET CURRENT POSITIONS
  // Pulls from employees table (current_position_id) — the source of truth
  // =========================
  async findCurrentPositions() {
    const employees = await this.prisma.employees.findMany({
      where: {
        is_active: true,
        NOT: {
          users: {
            is: {
              roles: {
                code: {
                  in: ['SUPER_ADMIN', 'SUPERADMIN', 'SYS_ADMIN'],
                },
              },
            },
          },
        },
      },
      include: {
        positions: {
          select: {
            id: true,
            title: true,
            code: true,
            grade_level: true,
            hierarchy_rank: true,
            is_managerial: true,
            is_executive: true,
          },
        },
        organization_nodes: {
          select: {
            id: true,
            name: true,
            code: true,
          },
        },
        employee_position_history_employee_position_history_employee_idToemployees:
          {
            where: {
              end_date: null,
            },
            include: {
              positions: {
                select: {
                  id: true,
                  title: true,
                  code: true,
                },
              },
              organization_nodes: {
                select: {
                  id: true,
                  name: true,
                },
              },
              employees_employee_position_history_approved_by_employee_idToemployees:
                {
                  select: {
                    id: true,
                    full_name: true,
                    employee_code: true,
                  },
                },
            },
            orderBy: {
              start_date: 'desc',
            },
            take: 1,
          },
      },
      orderBy: [
        { positions: { hierarchy_rank: 'asc' } },
        { created_at: 'desc' },
      ],
    });

    // Map to the shape the frontend expects
    return employees.map((emp) => {
      const currentHistoryRecord =
        emp
          .employee_position_history_employee_position_history_employee_idToemployees?.[0];

      return {
        id: currentHistoryRecord?.id || emp.id,
        employee_id: emp.id,
        position_id: emp.positions?.id || null,
        organization_node_id: emp.organization_nodes?.id || null,
        start_date: currentHistoryRecord?.start_date || emp.hire_date,
        end_date: null,
        change_type: currentHistoryRecord?.change_type || 'INITIAL',
        remarks: currentHistoryRecord?.remarks || null,
        employees_employee_position_history_employee_idToemployees: {
          id: emp.id,
          employee_code: emp.employee_code,
          first_name: emp.first_name,
          last_name: emp.last_name,
          full_name: emp.full_name,
          email: emp.email,
          is_active: emp.is_active,
          current_position_id: emp.current_position_id,
          organization_node_id: emp.organization_node_id,
          positions: emp.positions,
          organization_nodes: emp.organization_nodes,
        },
        positions: emp.positions,
        organization_nodes: emp.organization_nodes,
        employees_employee_position_history_approved_by_employee_idToemployees:
          currentHistoryRecord?.employees_employee_position_history_approved_by_employee_idToemployees ||
          null,
      };
    });
  }

  // =========================
  // GET POSITION HISTORY BY EMPLOYEE
  // Ordered: current (no end_date) first, then most recent to oldest
  // =========================
  async findByEmployee(employeeId: string) {
    const records = await this.prisma.employee_position_history.findMany({
      where: {
        employee_id: employeeId,
      },
      include: {
        positions: {
          select: {
            id: true,
            title: true,
            code: true,
            grade_level: true,
            hierarchy_rank: true,
            is_managerial: true,
            is_executive: true,
          },
        },
        organization_nodes: {
          select: {
            id: true,
            name: true,
            code: true,
          },
        },
        employees_employee_position_history_approved_by_employee_idToemployees:
          {
            select: {
              id: true,
              full_name: true,
              employee_code: true,
            },
          },
      },
      orderBy: {
        start_date: 'desc',
      },
    });

    // Sort: current position first (end_date is null), then by start_date desc
    records.sort((a, b) => {
      // Current position always first
      if (!a.end_date && b.end_date) return -1;
      if (a.end_date && !b.end_date) return 1;

      // Then by start_date descending (most recent first)
      const aStart = new Date(a.start_date).getTime();
      const bStart = new Date(b.start_date).getTime();
      return bStart - aStart;
    });

    // Add sequence number and duration to each record
    return records.map((record, index) => {
      const start = new Date(record.start_date);
      const end = record.end_date ? new Date(record.end_date) : new Date();
      const diffMs = end.getTime() - start.getTime();
      const diffYears = Math.floor(diffMs / (1000 * 60 * 60 * 24 * 365.25));
      const diffMonths = Math.floor(
        (diffMs % (1000 * 60 * 60 * 24 * 365.25)) /
          (1000 * 60 * 60 * 24 * 30.44),
      );

      const durationParts: string[] = [];
      if (diffYears > 0)
        durationParts.push(`${diffYears} yr${diffYears > 1 ? 's' : ''}`);
      if (diffMonths > 0)
        durationParts.push(`${diffMonths} mo${diffMonths > 1 ? 's' : ''}`);
      const duration = durationParts.join(' ') || '< 1 month';

      return {
        ...record,
        sequence: index + 1,
        is_current: !record.end_date,
        duration,
      };
    });
  }

  // =========================
  // GET ONE POSITION HISTORY
  // =========================
  async findOne(id: string) {
    const record = await this.prisma.employee_position_history.findUnique({
      where: { id },
      include: {
        employees_employee_position_history_employee_idToemployees: {
          select: {
            id: true,
            employee_code: true,
            first_name: true,
            last_name: true,
            full_name: true,
            email: true,
          },
        },
        positions: {
          select: {
            id: true,
            title: true,
            code: true,
          },
        },
        organization_nodes: {
          select: {
            id: true,
            name: true,
          },
        },
        employees_employee_position_history_approved_by_employee_idToemployees:
          {
            select: {
              id: true,
              full_name: true,
              employee_code: true,
            },
          },
      },
    });

    if (!record) {
      throw new NotFoundException('Position history record not found');
    }

    return record;
  }

  // =========================
  // GET EMPLOYEES FOR DROPDOWN
  // =========================
  async getEmployeesForDropdown(search?: string) {
    const whereClause: any = {
      is_active: true,
      users: {
        roles: {
          code: {
            notIn: ['SUPER_ADMIN', 'SUPERADMIN', 'SYS_ADMIN'],
          },
        },
      },
    };

    if (search && search.trim()) {
      const searchTerm = search.trim();
      whereClause.OR = [
        { full_name: { contains: searchTerm, mode: 'insensitive' } },
        { first_name: { contains: searchTerm, mode: 'insensitive' } },
        { last_name: { contains: searchTerm, mode: 'insensitive' } },
        { employee_code: { contains: searchTerm, mode: 'insensitive' } },
        { email: { contains: searchTerm, mode: 'insensitive' } },
      ];
    }

    return this.prisma.employees.findMany({
      where: whereClause,
      select: {
        id: true,
        employee_code: true,
        first_name: true,
        last_name: true,
        full_name: true,
        current_position_id: true,
        organization_node_id: true,
        positions: {
          select: {
            id: true,
            title: true,
          },
        },
        organization_nodes: {
          select: {
            id: true,
            name: true,
          },
        },
      },
      orderBy: {
        first_name: 'asc',
      },
      take: 50,
    });
  }

  // =========================
  // GET POSITIONS FOR DROPDOWN
  // =========================
  async getPositionsForDropdown(search?: string) {
    const whereClause: any = {
      is_active: true,
    };

    if (search && search.trim()) {
      const searchTerm = search.trim();
      whereClause.OR = [
        { title: { contains: searchTerm, mode: 'insensitive' } },
        { code: { contains: searchTerm, mode: 'insensitive' } },
      ];
    }

    const positions = await this.prisma.positions.findMany({
      where: whereClause,
      select: {
        id: true,
        title: true,
        code: true,
        is_managerial: true,
        is_executive: true,
        allowed_headcount: true,
        employees: {
          where: {
            is_active: true,
          },
          select: {
            id: true,
            full_name: true,
            employee_code: true,
          },
        },
      },
      orderBy: {
        title: 'asc',
      },
      take: 50,
    });

    return positions.map((position) => {
      const currentCount = position.employees.length;
      const allowed = position.allowed_headcount || 1;
      const isAtCapacity = currentCount >= allowed;

      return {
        id: position.id,
        title: position.title,
        code: position.code,
        is_managerial: position.is_managerial,
        is_executive: position.is_executive,
        allowed_headcount: allowed,
        current_headcount: currentCount,
        is_at_capacity: isAtCapacity,
        is_occupied:
          (position.is_managerial || position.is_executive) && currentCount > 0,
        current_holder:
          (position.is_managerial || position.is_executive) &&
          position.employees.length > 0
            ? position.employees[0]
            : null,
      };
    });
  }

  // =========================
  // GET ORGANIZATION NODES FOR DROPDOWN
  // =========================
  async getOrganizationNodesForDropdown(parentId?: string) {
    if (parentId) {
      const departments = await this.prisma.organization_nodes.findMany({
        where: {
          is_active: true,
          parent_node_id: parentId,
        },
        select: {
          id: true,
          name: true,
          code: true,
          parent_node_id: true,
          hierarchy_level: true,
          organization_node_types: {
            select: {
              id: true,
              name: true,
              code: true,
            },
          },
          other_organization_nodes: {
            where: {
              is_active: true,
            },
            select: {
              id: true,
            },
          },
        },
        orderBy: {
          name: 'asc',
        },
      });

      return departments.map((node) => ({
        id: node.id,
        name: node.name,
        code: node.code,
        parent_node_id: node.parent_node_id,
        hierarchy_level: node.hierarchy_level,
        node_type: node.organization_node_types,
        has_children: node.other_organization_nodes.length > 0,
      }));
    }

    const functions = await this.prisma.organization_nodes.findMany({
      where: {
        is_active: true,
        organization_node_types: {
          code: {
            in: ['FUNCTION', 'FN', 'FUNC'],
          },
        },
        code: {
          notIn: ['SYSTEM_ADMINISTRATOR', 'SYS_ADMIN', 'ADMIN'],
        },
      },
      select: {
        id: true,
        name: true,
        code: true,
        parent_node_id: true,
        hierarchy_level: true,
        organization_node_types: {
          select: {
            id: true,
            name: true,
            code: true,
          },
        },
        other_organization_nodes: {
          where: {
            is_active: true,
          },
          select: {
            id: true,
          },
        },
      },
      orderBy: {
        name: 'asc',
      },
    });

    return functions.map((node) => ({
      id: node.id,
      name: node.name,
      code: node.code,
      parent_node_id: node.parent_node_id,
      hierarchy_level: node.hierarchy_level,
      node_type: node.organization_node_types,
      has_children: node.other_organization_nodes.length > 0,
    }));
  }

  // =========================
  // GET STATISTICS
  // =========================
  async getStatistics() {
    const [totalPositionChanges, currentPositions, promotions, transfers] =
      await Promise.all([
        this.prisma.employee_position_history.count(),
        this.prisma.employees.count({
          where: { is_active: true },
        }),
        this.prisma.employee_position_history.count({
          where: {
            change_type: {
              in: ['Promotion', 'PROMOTION'],
            },
          },
        }),
        this.prisma.employee_position_history.count({
          where: {
            change_type: {
              in: ['Transfer', 'TRANSFER'],
            },
          },
        }),
      ]);

    return {
      totalPositionChanges,
      currentPositions,
      promotions,
      transfers,
    };
  }

  // =========================
  // CREATE POSITION HISTORY + AUDIT
  // =========================
  async create(
    dto: CreatePositionHistoryDto,
    actor?: { userId?: string; username?: string },
  ) {
    const employee = await this.prisma.employees.findUnique({
      where: { id: dto.employee_id },
    });

    if (!employee) {
      throw new NotFoundException('Employee not found');
    }

    const position = await this.prisma.positions.findUnique({
      where: { id: dto.position_id },
    });

    if (!position) {
      throw new NotFoundException('Position not found');
    }

    if (position.is_managerial || position.is_executive) {
      const existingHolder = await this.prisma.employees.findFirst({
        where: {
          current_position_id: dto.position_id,
          is_active: true,
          id: { not: dto.employee_id },
        },
      });

      if (existingHolder) {
        throw new BadRequestException(
          `This ${position.is_executive ? 'executive' : 'managerial'} position is already occupied by another employee`,
        );
      }
    }

    const orgNode = await this.prisma.organization_nodes.findUnique({
      where: { id: dto.organization_node_id },
    });

    if (!orgNode) {
      throw new NotFoundException('Organization node not found');
    }

    let approverEmployeeId: string | null = null;
    if (actor?.userId) {
      const approverUser = await this.prisma.users.findUnique({
        where: { id: actor.userId },
        select: { employee_id: true },
      });
      approverEmployeeId = approverUser?.employee_id || null;
    }

    const record = await this.prisma.employee_position_history.create({
      data: {
        employee_id: dto.employee_id,
        position_id: dto.position_id,
        organization_node_id: dto.organization_node_id,
        start_date: new Date(dto.start_date),
        end_date: dto.end_date ? new Date(dto.end_date) : null,
        change_type: dto.change_type,
        remarks: dto.remarks || null,
        approved_by_employee_id: approverEmployeeId,
      },
      include: {
        employees_employee_position_history_employee_idToemployees: {
          select: { full_name: true },
        },
        positions: {
          select: { title: true },
        },
      },
    });

    await this.auditService.log({
      userId: actor?.userId,
      username: actor?.username,
      action: 'CREATE_POSITION_HISTORY',
      entityType: 'EMPLOYEE_POSITION_HISTORY',
      entityId: record.id,
      newValues: {
        employee_id: dto.employee_id,
        employee_name:
          record.employees_employee_position_history_employee_idToemployees
            ?.full_name,
        position_title: record.positions?.title,
        change_type: dto.change_type,
        start_date: dto.start_date,
      },
    });

    return record;
  }

  // =========================
  // CHANGE EMPLOYEE POSITION
  // Updates: position history + employees.current_position_id + organization_node_id
  // =========================
  async changePosition(
    dto: ChangeEmployeePositionDto,
    actor?: { userId?: string; username?: string },
  ) {
    const employee = await this.prisma.employees.findUnique({
      where: { id: dto.employee_id },
      include: {
        positions: true,
        organization_nodes: true,
      },
    });

    if (!employee) {
      throw new NotFoundException('Employee not found');
    }

    const newPosition = await this.prisma.positions.findUnique({
      where: { id: dto.new_position_id },
    });

    if (!newPosition) {
      throw new NotFoundException('New position not found');
    }

    // Check headcount capacity
    if (newPosition.allowed_headcount) {
      const currentHolders = await this.prisma.employees.count({
        where: {
          current_position_id: dto.new_position_id,
          is_active: true,
          id: { not: dto.employee_id },
        },
      });

      if (currentHolders >= newPosition.allowed_headcount) {
        throw new BadRequestException(
          `This position has reached its maximum headcount of ${newPosition.allowed_headcount}`,
        );
      }
    }

    // Check managerial/executive occupancy
    if (newPosition.is_managerial || newPosition.is_executive) {
      const existingHolder = await this.prisma.employees.findFirst({
        where: {
          current_position_id: dto.new_position_id,
          is_active: true,
          id: { not: dto.employee_id },
        },
        select: {
          id: true,
          full_name: true,
          employee_code: true,
        },
      });

      if (existingHolder) {
        throw new BadRequestException(
          `This ${newPosition.is_executive ? 'executive' : 'managerial'} position is already occupied by ${existingHolder.full_name} (${existingHolder.employee_code})`,
        );
      }
    }

    const newOrgNode = await this.prisma.organization_nodes.findUnique({
      where: { id: dto.new_organization_node_id },
    });

    if (!newOrgNode) {
      throw new NotFoundException('Organization node not found');
    }

    let approverEmployeeId: string | null = null;
    if (actor?.userId) {
      const approverUser = await this.prisma.users.findUnique({
        where: { id: actor.userId },
        select: { employee_id: true },
      });
      approverEmployeeId = approverUser?.employee_id || null;
    }

    return this.prisma.$transaction(async (tx) => {
      // Close all open position history records for this employee
      await tx.employee_position_history.updateMany({
        where: {
          employee_id: dto.employee_id,
          end_date: null,
        },
        data: {
          end_date: new Date(dto.effective_date),
        },
      });

      // Create new position history record
      const newRecord = await tx.employee_position_history.create({
        data: {
          employee_id: dto.employee_id,
          position_id: dto.new_position_id,
          organization_node_id: dto.new_organization_node_id,
          start_date: new Date(dto.effective_date),
          end_date: null,
          change_type: dto.change_type,
          remarks: dto.remarks || null,
          approved_by_employee_id: approverEmployeeId,
        },
      });

      // Update employee's current position and organization node
      await tx.employees.update({
        where: { id: dto.employee_id },
        data: {
          current_position_id: dto.new_position_id,
          organization_node_id: dto.new_organization_node_id,
          updated_at: new Date(),
        },
      });

      // Update organization node role
      const existingOrgRole = await tx.organization_node_roles.findFirst({
        where: {
          employee_id: dto.employee_id,
          is_primary: true,
          is_active: true,
        },
      });

      if (existingOrgRole) {
        await tx.organization_node_roles.update({
          where: { id: existingOrgRole.id },
          data: {
            organization_node_id: dto.new_organization_node_id,
            updated_at: new Date(),
          },
        });
      }

      await tx.audit_logs.create({
        data: {
          user_id: actor?.userId,
          username: actor?.username,
          action: 'CHANGE_EMPLOYEE_POSITION',
          entity_type: 'EMPLOYEE',
          entity_id: dto.employee_id,
          old_values: {
            position_id: employee.current_position_id,
            position_title: employee.positions?.title,
            organization_node_id: employee.organization_node_id,
            organization_name: employee.organization_nodes?.name,
          },
          new_values: {
            position_id: dto.new_position_id,
            position_title: newPosition.title,
            organization_node_id: dto.new_organization_node_id,
            organization_name: newOrgNode.name,
            change_type: dto.change_type,
            effective_date: dto.effective_date,
          },
        },
      });

      return newRecord;
    });
  }

  // =========================
  // UPDATE POSITION HISTORY + AUDIT
  // =========================
  async update(
    id: string,
    dto: UpdatePositionHistoryDto,
    actor?: { userId?: string; username?: string },
  ) {
    const existing = await this.prisma.employee_position_history.findUnique({
      where: { id },
    });

    if (!existing) {
      throw new NotFoundException('Position history record not found');
    }

    if (dto.position_id && dto.position_id !== existing.position_id) {
      const newPosition = await this.prisma.positions.findUnique({
        where: { id: dto.position_id },
      });

      if (
        newPosition &&
        (newPosition.is_managerial || newPosition.is_executive)
      ) {
        const existingHolder = await this.prisma.employees.findFirst({
          where: {
            current_position_id: dto.position_id,
            is_active: true,
            id: { not: existing.employee_id },
          },
        });

        if (existingHolder) {
          throw new BadRequestException(
            `This ${newPosition.is_executive ? 'executive' : 'managerial'} position is already occupied`,
          );
        }
      }
    }

    // If updating a current record (no end_date) with a new position,
    // also update the employee's current_position_id
    const isCurrentRecord = !existing.end_date;

    const updated = await this.prisma.$transaction(async (tx) => {
      const updatedRecord = await tx.employee_position_history.update({
        where: { id },
        data: {
          ...(dto.position_id !== undefined && {
            position_id: dto.position_id,
          }),
          ...(dto.organization_node_id !== undefined && {
            organization_node_id: dto.organization_node_id,
          }),
          ...(dto.start_date !== undefined && {
            start_date: new Date(dto.start_date),
          }),
          ...(dto.end_date !== undefined && {
            end_date: dto.end_date ? new Date(dto.end_date) : null,
          }),
          ...(dto.change_type !== undefined && {
            change_type: dto.change_type,
          }),
          ...(dto.remarks !== undefined && { remarks: dto.remarks }),
        },
      });

      // Sync employee's current position if this is the current record
      if (isCurrentRecord && (dto.position_id || dto.organization_node_id)) {
        await tx.employees.update({
          where: { id: existing.employee_id },
          data: {
            ...(dto.position_id && { current_position_id: dto.position_id }),
            ...(dto.organization_node_id && {
              organization_node_id: dto.organization_node_id,
            }),
            updated_at: new Date(),
          },
        });
      }

      return updatedRecord;
    });

    await this.auditService.log({
      userId: actor?.userId,
      username: actor?.username,
      action: 'UPDATE_POSITION_HISTORY',
      entityType: 'EMPLOYEE_POSITION_HISTORY',
      entityId: id,
      oldValues: existing,
      newValues: updated,
    });

    return updated;
  }

  // =========================
  // DELETE POSITION HISTORY + AUDIT
  // =========================
  async remove(id: string, actor?: { userId?: string; username?: string }) {
    const existing = await this.prisma.employee_position_history.findUnique({
      where: { id },
      include: {
        employees_employee_position_history_employee_idToemployees: {
          select: { full_name: true },
        },
        positions: {
          select: { title: true },
        },
      },
    });

    if (!existing) {
      throw new NotFoundException('Position history record not found');
    }

    await this.prisma.employee_position_history.delete({
      where: { id },
    });

    await this.auditService.log({
      userId: actor?.userId,
      username: actor?.username,
      action: 'DELETE_POSITION_HISTORY',
      entityType: 'EMPLOYEE_POSITION_HISTORY',
      entityId: id,
      oldValues: {
        employee_name:
          existing.employees_employee_position_history_employee_idToemployees
            ?.full_name,
        position_title: existing.positions?.title,
        change_type: existing.change_type,
        start_date: existing.start_date,
        end_date: existing.end_date,
      },
    });

    return { message: 'Position history record deleted successfully' };
  }
}
