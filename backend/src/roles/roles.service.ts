import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateRoleDto } from './dto/create-role.dto';
import { UpdateRoleDto } from './dto/update-role.dto';
import { AuditService } from '../audit/audit.service';
import type { RoleRecord, RoleDetailRecord, ActorInfo } from './roles.types';

export * from './roles.types';

@Injectable()
export class RolesService {
  private readonly logger = new Logger(RolesService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  // =========================
  // SYSTEM ROLE GUARD
  // =========================
  private preventSystemRoleModification(role: any, action: string) {
    if (role.is_system_role) {
      throw new ForbiddenException(
        `Cannot ${action} a system role "${role.name}". System roles are protected.`,
      );
    }
  }

  // =========================
  // FIND ALL ROLES (WITH USER COUNT)
  // =========================
  async findAll(search?: string, status?: string): Promise<RoleRecord[]> {
    const where: any = {};

    if (status === 'active') where.is_active = true;
    if (status === 'inactive') where.is_active = false;

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { code: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ];
    }

    const roles = await this.prisma.roles.findMany({
      where,
      include: {
        _count: {
          select: { users: true },
        },
      },
      orderBy: { name: 'asc' },
    });

    return roles.map((role) => ({
      id: role.id,
      name: role.name,
      code: role.code,
      description: role.description,
      is_system_role: role.is_system_role,
      is_active: role.is_active,
      created_at: role.created_at.toISOString(),
      user_count: role._count.users,
    }));
  }

  // =========================
  // FIND ONE ROLE BY ID
  // =========================
  async findOne(id: string): Promise<RoleDetailRecord> {
    const role = await this.prisma.roles.findUnique({
      where: { id },
      include: {
        _count: {
          select: { users: true },
        },
        role_permissions: {
          include: {
            permissions: {
              select: {
                id: true,
                name: true,
                code: true,
                module_name: true,
              },
            },
          },
        },
      },
    });

    if (!role) {
      throw new NotFoundException('Role not found');
    }

    return {
      id: role.id,
      name: role.name,
      code: role.code,
      description: role.description,
      is_system_role: role.is_system_role,
      is_active: role.is_active,
      created_at: role.created_at.toISOString(),
      user_count: role._count.users,
      permissions: role.role_permissions.map((rp) => ({
        id: rp.permissions.id,
        name: rp.permissions.name,
        code: rp.permissions.code,
        module_name: rp.permissions.module_name,
      })),
    };
  }

  // =========================
  // CREATE ROLE
  // =========================
  async create(dto: CreateRoleDto, actor?: ActorInfo) {
    const existing = await this.prisma.roles.findFirst({
      where: {
        OR: [{ name: dto.name }, { code: dto.code }],
      },
    });

    if (existing) {
      throw new ConflictException(
        existing.name === dto.name
          ? 'A role with this name already exists'
          : 'A role with this code already exists',
      );
    }

    const role = await this.prisma.roles.create({
      data: {
        name: dto.name,
        code: dto.code.toUpperCase(),
        description: dto.description,
      },
    });

    await this.auditService.log({
      userId: actor?.userId,
      username: actor?.username,
      action: 'CREATE_ROLE',
      entityType: 'ROLE',
      entityId: role.id,
      newValues: {
        name: role.name,
        code: role.code,
        description: role.description,
      },
    });

    return { message: `Role "${role.name}" created successfully`, role };
  }

  // =========================
  // UPDATE ROLE
  // =========================
  async update(id: string, dto: UpdateRoleDto, actor?: ActorInfo) {
    const existingRole = await this.prisma.roles.findUnique({ where: { id } });
    if (!existingRole) throw new NotFoundException('Role not found');

    this.preventSystemRoleModification(existingRole, 'edit');

    if (dto.name || dto.code) {
      const orConditions: any[] = [];
      if (dto.name) orConditions.push({ name: dto.name });
      if (dto.code) orConditions.push({ code: dto.code });

      if (orConditions.length > 0) {
        const duplicate = await this.prisma.roles.findFirst({
          where: {
            AND: [{ id: { not: id } }, { OR: orConditions }],
          },
        });

        if (duplicate) {
          throw new ConflictException(
            'Role with this name or code already exists',
          );
        }
      }
    }

    const updatedRole = await this.prisma.roles.update({
      where: { id },
      data: {
        ...(dto.name && { name: dto.name }),
        ...(dto.code && { code: dto.code.toUpperCase() }),
        ...(dto.description !== undefined && { description: dto.description }),
      },
    });

    await this.auditService.log({
      userId: actor?.userId,
      username: actor?.username,
      action: 'UPDATE_ROLE',
      entityType: 'ROLE',
      entityId: updatedRole.id,
      oldValues: {
        name: existingRole.name,
        code: existingRole.code,
        description: existingRole.description,
      },
      newValues: {
        name: updatedRole.name,
        code: updatedRole.code,
        description: updatedRole.description,
      },
    });

    return {
      message: `Role "${updatedRole.name}" updated successfully`,
      role: updatedRole,
    };
  }

  // =========================
  // DELETE ROLE
  // =========================
  async delete(id: string, actor?: ActorInfo) {
    const role = await this.prisma.roles.findUnique({
      where: { id },
      include: {
        _count: { select: { users: true } },
      },
    });

    if (!role) throw new NotFoundException('Role not found');

    this.preventSystemRoleModification(role, 'delete');

    if (role._count.users > 0) {
      throw new BadRequestException(
        `Cannot delete role "${role.name}". ${role._count.users} user(s) are assigned to this role. Reassign them first.`,
      );
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.role_permissions.deleteMany({ where: { role_id: id } });
      await tx.roles.delete({ where: { id } });
    });

    await this.auditService.log({
      userId: actor?.userId,
      username: actor?.username,
      action: 'DELETE_ROLE',
      entityType: 'ROLE',
      entityId: id,
      oldValues: { name: role.name, code: role.code },
    });

    return { message: `Role "${role.name}" deleted successfully` };
  }

  // =========================
  // ACTIVATE ROLE
  // =========================
  async activateRole(id: string, actor?: ActorInfo) {
    const role = await this.prisma.roles.findUnique({ where: { id } });
    if (!role) throw new NotFoundException('Role not found');
    if (role.is_active) throw new BadRequestException('Role is already active');

    const updated = await this.prisma.roles.update({
      where: { id },
      data: { is_active: true },
    });

    await this.auditService.log({
      userId: actor?.userId,
      username: actor?.username,
      action: 'ACTIVATE_ROLE',
      entityType: 'ROLE',
      entityId: id,
      oldValues: { is_active: false },
      newValues: { is_active: true },
    });

    return {
      message: `Role "${updated.name}" activated successfully`,
      role: updated,
    };
  }

  // =========================
  // DEACTIVATE ROLE
  // =========================
  async deactivateRole(id: string, actor?: ActorInfo) {
    const role = await this.prisma.roles.findUnique({
      where: { id },
      include: { _count: { select: { users: true } } },
    });

    if (!role) throw new NotFoundException('Role not found');
    if (!role.is_active)
      throw new BadRequestException('Role is already inactive');

    this.preventSystemRoleModification(role, 'deactivate');

    if (role._count.users > 0) {
      throw new BadRequestException(
        `Cannot deactivate role "${role.name}". ${role._count.users} user(s) are still assigned. Reassign them first.`,
      );
    }

    const updated = await this.prisma.roles.update({
      where: { id },
      data: { is_active: false },
    });

    await this.auditService.log({
      userId: actor?.userId,
      username: actor?.username,
      action: 'DEACTIVATE_ROLE',
      entityType: 'ROLE',
      entityId: id,
      oldValues: { is_active: true },
      newValues: { is_active: false },
    });

    return {
      message: `Role "${updated.name}" deactivated successfully`,
      role: updated,
    };
  }
}
