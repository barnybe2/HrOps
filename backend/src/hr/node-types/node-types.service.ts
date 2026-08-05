import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';

import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../../audit/audit.service';

@Injectable()
export class NodeTypesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  // =========================
  // FIND ALL NODE TYPES
  // =========================
  async findAll() {
    return this.prisma.organization_node_types.findMany({
      where: {
        NOT: {
          code: 'ADMIN',
        },
      },
      orderBy: {
        hierarchy_order: 'asc',
      },
    });
  }

  // =========================
  // CREATE NODE TYPE + AUDIT
  // =========================
  async create(dto: any, actor?: { userId?: string; username?: string }) {
    const existing = await this.prisma.organization_node_types.findFirst({
      where: {
        OR: [{ name: dto.name }, { code: dto.code }],
      },
    });

    if (existing) {
      throw new ConflictException('Node type already exists');
    }

    const nodeType = await this.prisma.organization_node_types.create({
      data: dto,
    });

    await this.auditService.log({
      userId: actor?.userId,
      username: actor?.username,
      action: 'CREATE_NODE_TYPE',
      entityType: 'ORGANIZATION_NODE_TYPE',
      entityId: nodeType.id,
      newValues: nodeType,
    });

    return nodeType;
  }

  // =========================
  // UPDATE NODE TYPE + AUDIT
  // =========================
  async update(
    id: string,
    dto: any,
    actor?: { userId?: string; username?: string },
  ) {
    const existingNodeType =
      await this.prisma.organization_node_types.findUnique({
        where: { id },
      });

    if (!existingNodeType) {
      throw new NotFoundException('Node type not found');
    }

    const updatedNodeType = await this.prisma.organization_node_types.update({
      where: { id },
      data: dto,
    });

    await this.auditService.log({
      userId: actor?.userId,
      username: actor?.username,
      action: 'UPDATE_NODE_TYPE',
      entityType: 'ORGANIZATION_NODE_TYPE',
      entityId: updatedNodeType.id,
      oldValues: existingNodeType,
      newValues: updatedNodeType,
    });

    return updatedNodeType;
  }

  // =========================
  // TOGGLE STATUS + AUDIT
  // =========================
  async toggleStatus(
    id: string,
    actor?: { userId?: string; username?: string },
  ) {
    const nodeType = await this.prisma.organization_node_types.findUnique({
      where: { id },
    });

    if (!nodeType) {
      throw new NotFoundException('Node type not found');
    }

    const updatedNodeType = await this.prisma.organization_node_types.update({
      where: { id },
      data: {
        is_active: !nodeType.is_active,
      },
    });

    await this.auditService.log({
      userId: actor?.userId,
      username: actor?.username,
      action: updatedNodeType.is_active
        ? 'ACTIVATE_NODE_TYPE'
        : 'DEACTIVATE_NODE_TYPE',
      entityType: 'ORGANIZATION_NODE_TYPE',
      entityId: updatedNodeType.id,
      oldValues: { is_active: nodeType.is_active },
      newValues: { is_active: updatedNodeType.is_active },
    });

    return updatedNodeType;
  }
}
