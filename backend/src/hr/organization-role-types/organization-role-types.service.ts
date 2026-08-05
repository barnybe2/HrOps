import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';

import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../../audit/audit.service';

@Injectable()
export class OrganizationRoleTypesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  // =========================
  // FIND ALL ROLE TYPES
  // =========================
  async findAll() {
    return this.prisma.organization_role_types.findMany({
      orderBy: {
        hierarchy_rank: 'asc',
      },
    });
  }

  // =========================
  // FIND ONE ROLE TYPE
  // =========================
  async findOne(id: string) {
    const roleType = await this.prisma.organization_role_types.findUnique({
      where: { id },
    });

    if (!roleType) {
      throw new NotFoundException('Role type not found');
    }

    return roleType;
  }

  // =========================
  // CREATE ROLE TYPE + AUDIT
  // =========================
  async create(dto: any, actor?: { userId?: string; username?: string }) {
    const existing = await this.prisma.organization_role_types.findFirst({
      where: {
        OR: [{ name: dto.name }, { code: dto.code }],
      },
    });

    if (existing) {
      throw new ConflictException(
        'Role type with this name or code already exists',
      );
    }

    const roleType = await this.prisma.organization_role_types.create({
      data: dto,
    });

    await this.auditService.log({
      userId: actor?.userId,
      username: actor?.username,
      action: 'CREATE_ORGANIZATION_ROLE_TYPE',
      entityType: 'ORGANIZATION_ROLE_TYPE',
      entityId: roleType.id,
      newValues: roleType,
    });

    return roleType;
  }

  // =========================
  // UPDATE ROLE TYPE + AUDIT
  // =========================
  async update(
    id: string,
    dto: any,
    actor?: { userId?: string; username?: string },
  ) {
    const existingRoleType =
      await this.prisma.organization_role_types.findUnique({
        where: { id },
      });

    if (!existingRoleType) {
      throw new NotFoundException('Role type not found');
    }

    // Check for duplicate name or code (excluding current item)
    if (dto.name || dto.code) {
      const duplicate = await this.prisma.organization_role_types.findFirst({
        where: {
          AND: [
            { id: { not: id } },
            {
              OR: [
                ...(dto.name ? [{ name: dto.name }] : []),
                ...(dto.code ? [{ code: dto.code }] : []),
              ],
            },
          ],
        },
      });

      if (duplicate) {
        throw new ConflictException(
          'Role type with this name or code already exists',
        );
      }
    }

    const updatedRoleType = await this.prisma.organization_role_types.update({
      where: { id },
      data: dto,
    });

    await this.auditService.log({
      userId: actor?.userId,
      username: actor?.username,
      action: 'UPDATE_ORGANIZATION_ROLE_TYPE',
      entityType: 'ORGANIZATION_ROLE_TYPE',
      entityId: updatedRoleType.id,
      oldValues: existingRoleType,
      newValues: updatedRoleType,
    });

    return updatedRoleType;
  }

  // =========================
  // TOGGLE STATUS + AUDIT
  // =========================
  async toggleStatus(
    id: string,
    actor?: { userId?: string; username?: string },
  ) {
    const roleType = await this.prisma.organization_role_types.findUnique({
      where: { id },
    });

    if (!roleType) {
      throw new NotFoundException('Role type not found');
    }

    const updatedRoleType = await this.prisma.organization_role_types.update({
      where: { id },
      data: {
        is_active: !roleType.is_active,
      },
    });

    await this.auditService.log({
      userId: actor?.userId,
      username: actor?.username,
      action: updatedRoleType.is_active
        ? 'ACTIVATE_ORGANIZATION_ROLE_TYPE'
        : 'DEACTIVATE_ORGANIZATION_ROLE_TYPE',
      entityType: 'ORGANIZATION_ROLE_TYPE',
      entityId: updatedRoleType.id,
      oldValues: { is_active: roleType.is_active },
      newValues: { is_active: updatedRoleType.is_active },
    });

    return updatedRoleType;
  }

  // =========================
  // ACTIVATE ROLE TYPE + AUDIT
  // =========================
  async activate(id: string, actor?: { userId?: string; username?: string }) {
    const roleType = await this.prisma.organization_role_types.findUnique({
      where: { id },
    });

    if (!roleType) {
      throw new NotFoundException('Role type not found');
    }

    const updatedRoleType = await this.prisma.organization_role_types.update({
      where: { id },
      data: {
        is_active: true,
      },
    });

    await this.auditService.log({
      userId: actor?.userId,
      username: actor?.username,
      action: 'ACTIVATE_ORGANIZATION_ROLE_TYPE',
      entityType: 'ORGANIZATION_ROLE_TYPE',
      entityId: updatedRoleType.id,
      oldValues: { is_active: roleType.is_active },
      newValues: { is_active: true },
    });

    return updatedRoleType;
  }

  // =========================
  // DEACTIVATE ROLE TYPE + AUDIT
  // =========================
  async deactivate(id: string, actor?: { userId?: string; username?: string }) {
    const roleType = await this.prisma.organization_role_types.findUnique({
      where: { id },
    });

    if (!roleType) {
      throw new NotFoundException('Role type not found');
    }

    const updatedRoleType = await this.prisma.organization_role_types.update({
      where: { id },
      data: {
        is_active: false,
      },
    });

    await this.auditService.log({
      userId: actor?.userId,
      username: actor?.username,
      action: 'DEACTIVATE_ORGANIZATION_ROLE_TYPE',
      entityType: 'ORGANIZATION_ROLE_TYPE',
      entityId: updatedRoleType.id,
      oldValues: { is_active: roleType.is_active },
      newValues: { is_active: false },
    });

    return updatedRoleType;
  }
}
