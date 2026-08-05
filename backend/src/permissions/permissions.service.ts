import {
  Injectable,
  ConflictException,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePermissionDto } from './dto/create-permission.dto';
import { UpdatePermissionDto } from './dto/update-permission.dto';
import { AuditService } from '../audit/audit.service';
import type {
  PermissionRecord,
  RolePermissionsResponse,
  ActorInfo,
} from './permissions.types';

export * from './permissions.types';

@Injectable()
export class PermissionsService {
  private readonly logger = new Logger(PermissionsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  // =========================
  // FIND ALL PERMISSIONS
  // =========================
  async findAll(
    search?: string,
    module?: string,
    status?: string,
  ): Promise<PermissionRecord[]> {
    const where: any = {};

    if (status === 'active') where.is_active = true;
    if (status === 'inactive') where.is_active = false;

    if (module) {
      where.module_name = module;
    }

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { code: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ];
    }

    const permissions = await this.prisma.permissions.findMany({
      where,
      orderBy: [{ module_name: 'asc' }, { name: 'asc' }],
    });

    return permissions.map((p) => ({
      id: p.id,
      name: p.name,
      code: p.code,
      module_name: p.module_name,
      description: p.description,
      is_active: p.is_active,
      created_at: p.created_at.toISOString(),
    }));
  }

  // =========================
  // GET DISTINCT MODULES
  // =========================
  async getDistinctModules(): Promise<string[]> {
    const modules = await this.prisma.permissions.findMany({
      select: { module_name: true },
      distinct: ['module_name'],
      orderBy: { module_name: 'asc' },
    });

    return modules.map((m) => m.module_name);
  }

  // =========================
  // FIND ONE PERMISSION
  // =========================
  async findOne(id: string): Promise<PermissionRecord> {
    const permission = await this.prisma.permissions.findUnique({
      where: { id },
    });
    if (!permission) throw new NotFoundException('Permission not found');

    return {
      id: permission.id,
      name: permission.name,
      code: permission.code,
      module_name: permission.module_name,
      description: permission.description,
      is_active: permission.is_active,
      created_at: permission.created_at.toISOString(),
    };
  }

  // =========================
  // CREATE PERMISSION
  // =========================
  async create(dto: CreatePermissionDto, actor?: ActorInfo) {
    const existing = await this.prisma.permissions.findFirst({
      where: {
        OR: [{ name: dto.name }, { code: dto.code }],
      },
    });

    if (existing) {
      throw new ConflictException(
        existing.name === dto.name
          ? 'A permission with this name already exists'
          : 'A permission with this code already exists',
      );
    }

    const permission = await this.prisma.permissions.create({
      data: {
        name: dto.name,
        code: dto.code.toUpperCase(),
        module_name: dto.module_name.toUpperCase(),
        description: dto.description,
      },
    });

    await this.auditService.log({
      userId: actor?.userId,
      username: actor?.username,
      action: 'CREATE_PERMISSION',
      entityType: 'PERMISSION',
      entityId: permission.id,
      newValues: {
        name: permission.name,
        code: permission.code,
        module_name: permission.module_name,
      },
    });

    return {
      message: `Permission "${permission.name}" created successfully`,
      permission,
    };
  }

  // =========================
  // UPDATE PERMISSION
  // =========================
  async update(id: string, dto: UpdatePermissionDto, actor?: ActorInfo) {
    const existing = await this.prisma.permissions.findUnique({
      where: { id },
    });
    if (!existing) throw new NotFoundException('Permission not found');

    if (dto.name || dto.code) {
      const orConditions: any[] = [];
      if (dto.name) orConditions.push({ name: dto.name });
      if (dto.code) orConditions.push({ code: dto.code });

      if (orConditions.length > 0) {
        const duplicate = await this.prisma.permissions.findFirst({
          where: {
            AND: [{ id: { not: id } }, { OR: orConditions }],
          },
        });

        if (duplicate) {
          throw new ConflictException(
            'Permission with this name or code already exists',
          );
        }
      }
    }

    const updated = await this.prisma.permissions.update({
      where: { id },
      data: {
        ...(dto.name && { name: dto.name }),
        ...(dto.code && { code: dto.code.toUpperCase() }),
        ...(dto.module_name && { module_name: dto.module_name.toUpperCase() }),
        ...(dto.description !== undefined && { description: dto.description }),
      },
    });

    await this.auditService.log({
      userId: actor?.userId,
      username: actor?.username,
      action: 'UPDATE_PERMISSION',
      entityType: 'PERMISSION',
      entityId: id,
      oldValues: {
        name: existing.name,
        code: existing.code,
        module_name: existing.module_name,
      },
      newValues: {
        name: updated.name,
        code: updated.code,
        module_name: updated.module_name,
      },
    });

    return {
      message: `Permission "${updated.name}" updated successfully`,
      permission: updated,
    };
  }

  // =========================
  // ACTIVATE PERMISSION
  // =========================
  async activatePermission(id: string, actor?: ActorInfo) {
    const permission = await this.prisma.permissions.findUnique({
      where: { id },
    });
    if (!permission) throw new NotFoundException('Permission not found');
    if (permission.is_active)
      throw new BadRequestException('Permission is already active');

    const updated = await this.prisma.permissions.update({
      where: { id },
      data: { is_active: true },
    });

    await this.auditService.log({
      userId: actor?.userId,
      username: actor?.username,
      action: 'ACTIVATE_PERMISSION',
      entityType: 'PERMISSION',
      entityId: id,
      oldValues: { is_active: false },
      newValues: { is_active: true },
    });

    return {
      message: `Permission "${updated.name}" activated`,
      permission: updated,
    };
  }

  // =========================
  // DEACTIVATE PERMISSION
  // =========================
  async deactivatePermission(id: string, actor?: ActorInfo) {
    const permission = await this.prisma.permissions.findUnique({
      where: { id },
    });
    if (!permission) throw new NotFoundException('Permission not found');
    if (!permission.is_active)
      throw new BadRequestException('Permission is already inactive');

    const updated = await this.prisma.permissions.update({
      where: { id },
      data: { is_active: false },
    });

    await this.auditService.log({
      userId: actor?.userId,
      username: actor?.username,
      action: 'DEACTIVATE_PERMISSION',
      entityType: 'PERMISSION',
      entityId: id,
      oldValues: { is_active: true },
      newValues: { is_active: false },
    });

    return {
      message: `Permission "${updated.name}" deactivated`,
      permission: updated,
    };
  }

  // =========================
  // GET ROLE PERMISSIONS
  // =========================
  async getRolePermissions(roleId: string): Promise<RolePermissionsResponse> {
    const role = await this.prisma.roles.findUnique({
      where: { id: roleId },
      include: {
        role_permissions: {
          include: {
            permissions: true,
          },
        },
      },
    });

    if (!role) throw new NotFoundException('Role not found');

    const permissions = role.role_permissions.map((rp) => ({
      id: rp.permissions.id,
      name: rp.permissions.name,
      code: rp.permissions.code,
      module_name: rp.permissions.module_name,
      description: rp.permissions.description,
      is_active: rp.permissions.is_active,
      created_at: rp.permissions.created_at.toISOString(),
    }));

    return {
      roleId: role.id,
      roleName: role.name,
      roleCode: role.code,
      permissions,
      totalPermissions: permissions.length,
    };
  }

  // =========================
  // UPDATE ROLE PERMISSIONS
  // =========================
  async updateRolePermissions(
    roleId: string,
    permissionIds: string[],
    actor?: ActorInfo,
  ) {
    const role = await this.prisma.roles.findUnique({
      where: { id: roleId },
      include: {
        role_permissions: {
          include: {
            permissions: { select: { id: true, name: true, code: true } },
          },
        },
      },
    });

    if (!role) throw new NotFoundException('Role not found');

    // Validate all permission IDs exist
    if (permissionIds.length > 0) {
      const validPermissions = await this.prisma.permissions.count({
        where: { id: { in: permissionIds } },
      });

      if (validPermissions !== permissionIds.length) {
        throw new BadRequestException('One or more permission IDs are invalid');
      }
    }

    const oldPermissions = role.role_permissions.map((rp) => ({
      id: rp.permissions.id,
      name: rp.permissions.name,
      code: rp.permissions.code,
    }));

    await this.prisma.$transaction(async (tx) => {
      await tx.role_permissions.deleteMany({ where: { role_id: roleId } });

      if (permissionIds.length > 0) {
        await tx.role_permissions.createMany({
          data: permissionIds.map((permId) => ({
            role_id: roleId,
            permission_id: permId,
          })),
        });
      }
    });

    // Get updated permissions
    const updatedRole = await this.prisma.roles.findUnique({
      where: { id: roleId },
      include: {
        role_permissions: {
          include: {
            permissions: { select: { id: true, name: true, code: true } },
          },
        },
      },
    });

    const newPermissions =
      updatedRole?.role_permissions.map((rp) => ({
        id: rp.permissions.id,
        name: rp.permissions.name,
        code: rp.permissions.code,
      })) || [];

    await this.auditService.log({
      userId: actor?.userId,
      username: actor?.username,
      action: 'ASSIGN_PERMISSIONS_TO_ROLE',
      entityType: 'ROLE',
      entityId: roleId,
      oldValues: oldPermissions,
      newValues: newPermissions,
    });

    return {
      message: `Permissions updated for role "${role.name}" (${newPermissions.length} permissions)`,
      roleId: role.id,
      roleName: role.name,
      permissions: newPermissions,
      totalPermissions: newPermissions.length,
    };
  }
}
