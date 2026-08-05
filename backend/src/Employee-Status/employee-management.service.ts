import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { CreateEmployeeStatusDto } from './dto/create-employee-status.dto';
import { UpdateEmployeeStatusDto } from './dto/update-employee-status.dto';
import { AssignEmployeeStatusDto } from './dto/assign-employee-status.dto';

@Injectable()
export class EmployeeManagementService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  // =============================================
  //   EMPLOYEE STATUSES (CRUD)
  // =============================================

  // =========================
  // GET ALL STATUSES
  // =========================
  async findAllStatuses() {
    return this.prisma.employee_statuses.findMany({
      orderBy: { name: 'asc' },
    });
  }

  // =========================
  // GET ONE STATUS
  // =========================
  async findOneStatus(id: string) {
    const status = await this.prisma.employee_statuses.findUnique({
      where: { id },
    });

    if (!status) {
      throw new NotFoundException('Employee status not found');
    }

    return status;
  }

  // =========================
  // CREATE STATUS + AUDIT
  // =========================
  async createStatus(
    dto: CreateEmployeeStatusDto,
    actor?: { userId?: string; username?: string },
  ) {
    // Check for duplicate name
    const existingName = await this.prisma.employee_statuses.findUnique({
      where: { name: dto.name },
    });

    if (existingName) {
      throw new ConflictException('A status with this name already exists');
    }

    // Check for duplicate code
    const existingCode = await this.prisma.employee_statuses.findUnique({
      where: { code: dto.code },
    });

    if (existingCode) {
      throw new ConflictException('A status with this code already exists');
    }

    const status = await this.prisma.employee_statuses.create({
      data: {
        name: dto.name,
        code: dto.code.toUpperCase(),
        description: dto.description || null,
        is_active: dto.is_active ?? true,
      },
    });

    await this.auditService.log({
      userId: actor?.userId,
      username: actor?.username,
      action: 'CREATE_EMPLOYEE_STATUS',
      entityType: 'EMPLOYEE_STATUS',
      entityId: status.id,
      newValues: {
        name: status.name,
        code: status.code,
        description: status.description,
      },
    });

    return status;
  }

  // =========================
  // UPDATE STATUS + AUDIT
  // =========================
  async updateStatus(
    id: string,
    dto: UpdateEmployeeStatusDto,
    actor?: { userId?: string; username?: string },
  ) {
    const existing = await this.prisma.employee_statuses.findUnique({
      where: { id },
    });

    if (!existing) {
      throw new NotFoundException('Employee status not found');
    }

    // Check duplicate name
    if (dto.name && dto.name !== existing.name) {
      const duplicateName = await this.prisma.employee_statuses.findUnique({
        where: { name: dto.name },
      });
      if (duplicateName) {
        throw new ConflictException('A status with this name already exists');
      }
    }

    // Check duplicate code
    if (dto.code && dto.code !== existing.code) {
      const duplicateCode = await this.prisma.employee_statuses.findUnique({
        where: { code: dto.code },
      });
      if (duplicateCode) {
        throw new ConflictException('A status with this code already exists');
      }
    }

    const updated = await this.prisma.employee_statuses.update({
      where: { id },
      data: {
        ...(dto.name !== undefined && { name: dto.name }),
        ...(dto.code !== undefined && { code: dto.code.toUpperCase() }),
        ...(dto.description !== undefined && {
          description: dto.description || null,
        }),
        ...(dto.is_active !== undefined && { is_active: dto.is_active }),
      },
    });

    await this.auditService.log({
      userId: actor?.userId,
      username: actor?.username,
      action: 'UPDATE_EMPLOYEE_STATUS',
      entityType: 'EMPLOYEE_STATUS',
      entityId: id,
      oldValues: existing,
      newValues: updated,
    });

    return updated;
  }

  // =========================
  // DELETE STATUS + AUDIT
  // =========================
  async deleteStatus(
    id: string,
    actor?: { userId?: string; username?: string },
  ) {
    const existing = await this.prisma.employee_statuses.findUnique({
      where: { id },
    });

    if (!existing) {
      throw new NotFoundException('Employee status not found');
    }

    // Check if any employee is using this status
    const employeesUsingStatus = await this.prisma.employees.count({
      where: { employee_status_id: id },
    });

    if (employeesUsingStatus > 0) {
      throw new ConflictException(
        `Cannot delete: ${employeesUsingStatus} employee(s) are currently assigned to this status`,
      );
    }

    await this.prisma.employee_statuses.delete({
      where: { id },
    });

    await this.auditService.log({
      userId: actor?.userId,
      username: actor?.username,
      action: 'DELETE_EMPLOYEE_STATUS',
      entityType: 'EMPLOYEE_STATUS',
      entityId: id,
      oldValues: {
        name: existing.name,
        code: existing.code,
      },
    });

    return { message: 'Employee status deleted successfully' };
  }

  // =============================================
  //   EMPLOYEE LIST WITH STATUS
  // =============================================

  // =========================
  // GET ALL EMPLOYEES WITH STATUS
  // =========================
  async findAllEmployeesWithStatus() {
    return this.prisma.employees.findMany({
      include: {
        employee_statuses: true,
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
        created_at: 'desc',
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
        email: true,
        employee_status_id: true,
        employee_statuses: {
          select: {
            id: true,
            name: true,
            code: true,
          },
        },
      },
      orderBy: {
        first_name: 'asc',
      },
    });
  }

  // =============================================
  //   ASSIGN STATUS TO EMPLOYEE + ARCHIVE
  // =============================================

  // =========================
  // ASSIGN STATUS + AUDIT
  // Archives old data to employee_history
  // =========================
  async assignStatus(
    dto: AssignEmployeeStatusDto,
    actor?: { userId?: string; username?: string },
  ) {
    // Verify employee exists
    const employee = await this.prisma.employees.findUnique({
      where: { id: dto.employee_id },
      include: {
        employee_statuses: true,
      },
    });

    if (!employee) {
      throw new NotFoundException('Employee not found');
    }

    // Verify new status exists
    const newStatus = await this.prisma.employee_statuses.findUnique({
      where: { id: dto.status_id },
    });

    if (!newStatus) {
      throw new NotFoundException('Employee status not found');
    }

    // Get the archiver employee ID
    let archivedByEmployeeId: string | null = null;
    if (actor?.userId) {
      const archiverUser = await this.prisma.users.findUnique({
        where: { id: actor.userId },
        select: { employee_id: true },
      });
      archivedByEmployeeId = archiverUser?.employee_id || null;
    }

    return this.prisma.$transaction(async (tx) => {
      // Create employee_history snapshot
      await tx.employee_history.create({
        data: {
          employee_id: employee.id,
          employee_code: employee.employee_code,
          full_name: employee.full_name,
          email: employee.email,
          status_id: employee.employee_status_id,
          status_code: employee.employee_statuses?.code || null,
          status_name: employee.employee_statuses?.name || null,
          archived_reason:
            dto.archived_reason ||
            `Status changed from ${employee.employee_statuses?.name || 'Unknown'} to ${newStatus.name}`,
          archived_at: new Date(),
          original_created_at: employee.created_at,
          original_updated_at: employee.updated_at,
          archived_by: archivedByEmployeeId,
          snapshot: {
            employee_code: employee.employee_code,
            first_name: employee.first_name,
            middle_name: employee.middle_name,
            last_name: employee.last_name,
            full_name: employee.full_name,
            email: employee.email,
            phone_number: employee.phone_number,
            gender: employee.gender,
            hire_date: employee.hire_date,
            is_active: employee.is_active,
            old_status_id: employee.employee_status_id,
            old_status_name: employee.employee_statuses?.name,
            new_status_id: dto.status_id,
            new_status_name: newStatus.name,
          },
        },
      });

      // Update employee's status
      const updatedEmployee = await tx.employees.update({
        where: { id: dto.employee_id },
        data: {
          employee_status_id: dto.status_id,
          updated_at: new Date(),
        },
        include: {
          employee_statuses: true,
        },
      });

      // Audit log
      await tx.audit_logs.create({
        data: {
          user_id: actor?.userId,
          username: actor?.username,
          action: 'ASSIGN_EMPLOYEE_STATUS',
          entity_type: 'EMPLOYEE',
          entity_id: dto.employee_id,
          old_values: {
            status_id: employee.employee_status_id,
            status_name: employee.employee_statuses?.name,
          },
          new_values: {
            status_id: dto.status_id,
            status_name: newStatus.name,
            archived_reason: dto.archived_reason,
          },
        },
      });

      return updatedEmployee;
    });
  }

  // =============================================
  //   EMPLOYEE HISTORY
  // =============================================

  // =========================
  // GET ALL EMPLOYEE HISTORY
  // =========================
  async findAllHistory() {
    return this.prisma.employee_history.findMany({
      include: {
        employee_statuses: true,
      },
      orderBy: {
        archived_at: 'desc',
      },
    });
  }

  // =========================
  // GET EMPLOYEE HISTORY BY EMPLOYEE
  // =========================
  async findHistoryByEmployee(employeeId: string) {
    return this.prisma.employee_history.findMany({
      where: {
        employee_id: employeeId,
      },
      include: {
        employee_statuses: true,
      },
      orderBy: {
        archived_at: 'desc',
      },
    });
  }

  // =============================================
  //   STATISTICS
  // =============================================

  async getStatistics() {
    const [totalEmployees, totalStatuses, totalHistoryRecords, statusCounts] =
      await Promise.all([
        this.prisma.employees.count(),
        this.prisma.employee_statuses.count({ where: { is_active: true } }),
        this.prisma.employee_history.count(),
        this.prisma.employees.groupBy({
          by: ['employee_status_id'],
          _count: { id: true },
        }),
      ]);

    // Get status names for counts
    const statusIds = statusCounts.map((s) => s.employee_status_id);
    const statuses = await this.prisma.employee_statuses.findMany({
      where: { id: { in: statusIds } },
      select: { id: true, name: true },
    });

    const statusBreakdown = statusCounts.map((sc) => ({
      status_id: sc.employee_status_id,
      status_name:
        statuses.find((s) => s.id === sc.employee_status_id)?.name || 'Unknown',
      count: sc._count.id,
    }));

    return {
      totalEmployees,
      totalStatuses,
      totalHistoryRecords,
      statusBreakdown,
    };
  }
}
