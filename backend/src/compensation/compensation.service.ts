import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { CreateCompensationDto } from './dto/create-compensation.dto';
import { UpdateCompensationDto } from './dto/update-compensation.dto';

@Injectable()
export class CompensationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  // =========================
  // GET ALL COMPENSATIONS
  // =========================
  async findAll() {
    return this.prisma.employee_compensation.findMany({
      include: {
        employees_employee_compensation_employee_idToemployees: {
          select: {
            id: true,
            employee_code: true,
            first_name: true,
            last_name: true,
            full_name: true,
            email: true,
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
        },
        employees_employee_compensation_approved_by_employee_idToemployees: {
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
  // GET ACTIVE COMPENSATIONS ONLY
  // =========================
  async findActive() {
    return this.prisma.employee_compensation.findMany({
      where: {
        is_active: true,
      },
      include: {
        employees_employee_compensation_employee_idToemployees: {
          select: {
            id: true,
            employee_code: true,
            first_name: true,
            last_name: true,
            full_name: true,
            email: true,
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
        },
        employees_employee_compensation_approved_by_employee_idToemployees: {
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
  // GET ONE COMPENSATION
  // =========================
  async findOne(id: string) {
    const compensation = await this.prisma.employee_compensation.findUnique({
      where: { id },
      include: {
        employees_employee_compensation_employee_idToemployees: {
          select: {
            id: true,
            employee_code: true,
            first_name: true,
            last_name: true,
            full_name: true,
            email: true,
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
        },
        employees_employee_compensation_approved_by_employee_idToemployees: {
          select: {
            id: true,
            full_name: true,
            employee_code: true,
          },
        },
      },
    });

    if (!compensation) {
      throw new NotFoundException('Compensation record not found');
    }

    return compensation;
  }

  // =========================
  // GET COMPENSATIONS BY EMPLOYEE
  // =========================
  async findByEmployee(employeeId: string) {
    return this.prisma.employee_compensation.findMany({
      where: {
        employee_id: employeeId,
      },
      include: {
        employees_employee_compensation_approved_by_employee_idToemployees: {
          select: {
            id: true,
            full_name: true,
            employee_code: true,
          },
        },
      },
      orderBy: {
        effective_from: 'desc',
      },
    });
  }

  // =========================
  // GET EMPLOYEES FOR DROPDOWN
  // =========================
  async getEmployeesForDropdown() {
    return this.prisma.employees.findMany({
      where: {
        is_active: true,
      },
      select: {
        id: true,
        employee_code: true,
        first_name: true,
        last_name: true,
        full_name: true,
        positions: {
          select: {
            title: true,
          },
        },
      },
      orderBy: {
        first_name: 'asc',
      },
    });
  }

  // =========================
  // CREATE COMPENSATION + AUDIT
  // =========================
  async create(
    dto: CreateCompensationDto,
    actor?: { userId?: string; username?: string },
  ) {
    // Verify employee exists
    const employee = await this.prisma.employees.findUnique({
      where: { id: dto.employee_id },
    });

    if (!employee) {
      throw new NotFoundException('Employee not found');
    }

    // Deactivate any existing active compensation for this employee
    await this.prisma.employee_compensation.updateMany({
      where: {
        employee_id: dto.employee_id,
        is_active: true,
      },
      data: {
        is_active: false,
        effective_to: new Date(dto.effective_from),
      },
    });

    // Get the approver employee ID from the actor's user
    let approverEmployeeId: string | null = null;
    if (actor?.userId) {
      const approverUser = await this.prisma.users.findUnique({
        where: { id: actor.userId },
        select: { employee_id: true },
      });
      approverEmployeeId = approverUser?.employee_id || null;
    }

    // Create new compensation
    const compensation = await this.prisma.employee_compensation.create({
      data: {
        employee_id: dto.employee_id,
        basic_salary: dto.basic_salary,
        currency: dto.currency || 'ETB',
        effective_from: new Date(dto.effective_from),
        effective_to: dto.effective_to ? new Date(dto.effective_to) : null,
        change_reason: dto.change_reason || null,
        approved_by_employee_id: approverEmployeeId,
        is_active: true,
      },
      include: {
        employees_employee_compensation_employee_idToemployees: {
          select: {
            full_name: true,
            employee_code: true,
          },
        },
      },
    });

    // Audit log
    await this.auditService.log({
      userId: actor?.userId,
      username: actor?.username,
      action: 'CREATE_COMPENSATION',
      entityType: 'EMPLOYEE_COMPENSATION',
      entityId: compensation.id,
      newValues: {
        employee_id: dto.employee_id,
        employee_name:
          compensation.employees_employee_compensation_employee_idToemployees
            ?.full_name,
        basic_salary: dto.basic_salary,
        currency: dto.currency || 'ETB',
        effective_from: dto.effective_from,
        change_reason: dto.change_reason,
      },
    });

    return compensation;
  }

  // =========================
  // UPDATE COMPENSATION + AUDIT
  // =========================
  async update(
    id: string,
    dto: UpdateCompensationDto,
    actor?: { userId?: string; username?: string },
  ) {
    const existing = await this.prisma.employee_compensation.findUnique({
      where: { id },
    });

    if (!existing) {
      throw new NotFoundException('Compensation record not found');
    }

    const updated = await this.prisma.employee_compensation.update({
      where: { id },
      data: {
        ...(dto.basic_salary !== undefined && {
          basic_salary: dto.basic_salary,
        }),
        ...(dto.currency !== undefined && { currency: dto.currency }),
        ...(dto.effective_from !== undefined && {
          effective_from: new Date(dto.effective_from),
        }),
        ...(dto.effective_to !== undefined && {
          effective_to: dto.effective_to ? new Date(dto.effective_to) : null,
        }),
        ...(dto.change_reason !== undefined && {
          change_reason: dto.change_reason,
        }),
        ...(dto.is_active !== undefined && { is_active: dto.is_active }),
      },
    });

    // Audit log
    await this.auditService.log({
      userId: actor?.userId,
      username: actor?.username,
      action: 'UPDATE_COMPENSATION',
      entityType: 'EMPLOYEE_COMPENSATION',
      entityId: id,
      oldValues: existing,
      newValues: updated,
    });

    return updated;
  }

  // =========================
  // DEACTIVATE COMPENSATION + AUDIT
  // =========================
  async deactivate(id: string, actor?: { userId?: string; username?: string }) {
    const existing = await this.prisma.employee_compensation.findUnique({
      where: { id },
    });

    if (!existing) {
      throw new NotFoundException('Compensation record not found');
    }

    const updated = await this.prisma.employee_compensation.update({
      where: { id },
      data: {
        is_active: false,
        effective_to: new Date(),
      },
    });

    // Audit log
    await this.auditService.log({
      userId: actor?.userId,
      username: actor?.username,
      action: 'DEACTIVATE_COMPENSATION',
      entityType: 'EMPLOYEE_COMPENSATION',
      entityId: id,
      oldValues: { is_active: existing.is_active },
      newValues: { is_active: false },
    });

    return updated;
  }

  // =========================
  // GET SALARY STATISTICS
  // =========================
  async getStatistics() {
    const activeCompensations =
      await this.prisma.employee_compensation.findMany({
        where: { is_active: true },
        select: { basic_salary: true },
      });

    const totalEmployeesWithSalary = activeCompensations.length;
    const salaries = activeCompensations.map((c) => Number(c.basic_salary));

    const totalSalary = salaries.reduce((sum, s) => sum + s, 0);
    const avgSalary =
      totalEmployeesWithSalary > 0 ? totalSalary / totalEmployeesWithSalary : 0;
    const maxSalary = salaries.length > 0 ? Math.max(...salaries) : 0;
    const minSalary = salaries.length > 0 ? Math.min(...salaries) : 0;

    return {
      totalEmployeesWithSalary,
      totalSalary,
      avgSalary: Math.round(avgSalary * 100) / 100,
      maxSalary,
      minSalary,
    };
  }
}
