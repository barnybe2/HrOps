import { Injectable, NotFoundException } from '@nestjs/common';

import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../../audit/audit.service';

@Injectable()
export class RoleAssignmentService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  // =========================
  // GET PENDING COUNT
  // =========================
  async getPendingCount() {
    const count = await this.prisma.role_assignment_requests.count({
      where: {
        status: 'PENDING',
      },
    });

    return { count };
  }
  // =========================
  // GET AVAILABLE ROLES
  // =========================
  async getAvailableRoles() {
    return this.prisma.roles.findMany({
      where: {
        is_active: true,
      },
      orderBy: {
        name: 'asc',
      },
    });
  }

  // =========================
  // GET PENDING REQUESTS
  // =========================
  async getPendingRequests() {
    return this.prisma.role_assignment_requests.findMany({
      where: {
        status: 'PENDING',
      },
      include: {
        employees: {
          include: {
            organization_nodes: true,
            positions: true,
          },
        },
        users_role_assignment_requests_user_idTousers: true,
      },
      orderBy: {
        created_at: 'desc',
      },
    });
  }

  // =========================
  // GET ALL REQUESTS
  // =========================
  async getAllRequests() {
    return this.prisma.role_assignment_requests.findMany({
      include: {
        employees: {
          include: {
            organization_nodes: true,
            positions: true,
          },
        },
        users_role_assignment_requests_user_idTousers: true,
        roles: true,
        users_role_assignment_requests_assigned_byTousers: true,
      },
      orderBy: {
        created_at: 'desc',
      },
    });
  }

  // =========================
  // ASSIGN ROLE + AUDIT
  // =========================
  async assignRole(
    requestId: string,
    roleId: string,
    adminUserId: string,
    adminUsername?: string,
  ) {
    const request = await this.prisma.role_assignment_requests.findUnique({
      where: {
        id: requestId,
      },
      include: {
        users_role_assignment_requests_user_idTousers: true,
        employees: true,
      },
    });

    if (!request) {
      throw new NotFoundException('Assignment request not found');
    }

    if (request.status !== 'PENDING') {
      throw new NotFoundException('Assignment request is no longer pending');
    }

    const role = await this.prisma.roles.findUnique({
      where: { id: roleId },
    });

    if (!role) {
      throw new NotFoundException('Role not found');
    }

    // Update user role
    await this.prisma.users.update({
      where: {
        id: request.user_id,
      },
      data: {
        role_id: roleId,
      },
    });

    // Update the assignment request
    await this.prisma.role_assignment_requests.update({
      where: {
        id: requestId,
      },
      data: {
        status: 'COMPLETED',
        assigned_role_id: roleId,
        assigned_by: adminUserId,
        assigned_at: new Date(),
      },
    });

    // Audit log
    await this.auditService.log({
      userId: adminUserId,
      username: adminUsername,
      action: 'ASSIGN_ROLE_FROM_REQUEST',
      entityType: 'USER',
      entityId: request.user_id,
      oldValues: {
        request_id: requestId,
        employee_name: request.employees
          ? `${request.employees.first_name} ${request.employees.last_name}`
          : 'Unknown',
      },
      newValues: {
        role_id: roleId,
        role_name: role.name,
      },
    });

    return {
      message: 'Role assigned successfully',
    };
  }
}
