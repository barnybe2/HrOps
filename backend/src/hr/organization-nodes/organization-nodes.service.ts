import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';

import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../../audit/audit.service';
import { CreateNodeDto } from './dto/create-node.dto';
import { UpdateNodeDto } from './dto/update-node.dto';

@Injectable()
export class OrganizationNodesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  // =========================
  // CREATE NODE + AUDIT
  // =========================
  async create(
    dto: CreateNodeDto,
    actor?: { userId?: string; username?: string },
  ) {
    const existing = await this.prisma.organization_nodes.findFirst({
      where: {
        name: dto.name,
      },
    });

    if (existing) {
      throw new ConflictException('Organization node already exists');
    }

    let hierarchyLevel = 1;

    if (dto.parent_node_id) {
      const parent = await this.prisma.organization_nodes.findUnique({
        where: {
          id: dto.parent_node_id,
        },
      });

      if (!parent) {
        throw new NotFoundException('Parent node not found');
      }

      hierarchyLevel = parent.hierarchy_level + 1;
    }

    const node = await this.prisma.organization_nodes.create({
      data: {
        parent_node_id: dto.parent_node_id,
        node_type_id: dto.node_type_id,
        name: dto.name,
        code: dto.code,
        description: dto.description,
        hierarchy_level: hierarchyLevel,
      },
    });

    await this.auditService.log({
      userId: actor?.userId,
      username: actor?.username,
      action: 'CREATE_ORGANIZATION_NODE',
      entityType: 'ORGANIZATION_NODE',
      entityId: node.id,
      newValues: node,
    });

    return node;
  }

  // =========================
  // FIND ALL NODES
  // =========================
  async findAll() {
    return this.prisma.organization_nodes.findMany({
      include: {
        organization_node_types: true,
        organization_nodes: true,
      },
      orderBy: {
        hierarchy_level: 'asc',
      },
    });
  }

  // =========================
  // GET TREE
  // =========================
  async getTree() {
    return this.prisma.organization_nodes.findMany({
      where: {
        is_active: true,
        code: {
          notIn: ['SYSTEM_ADMINISTRATOR', 'SUPER_ADMINS', 'ADMIN'],
        },
      },
      include: {
        organization_node_types: true,
        organization_nodes: {
          select: {
            id: true,
            name: true,
            code: true,
          },
        },
      },
      orderBy: [{ hierarchy_level: 'asc' }, { name: 'asc' }],
    });
  }

  // =========================
  // FIND ONE NODE
  // =========================
  async findOne(id: string) {
    const node = await this.prisma.organization_nodes.findUnique({
      where: {
        id,
      },
      include: {
        organization_node_types: true,
        organization_nodes: true,
      },
    });

    if (!node) {
      throw new NotFoundException('Organization node not found');
    }

    return node;
  }

  // =========================
  // UPDATE NODE + AUDIT
  // =========================
  async update(
    id: string,
    dto: UpdateNodeDto,
    actor?: { userId?: string; username?: string },
  ) {
    const existingNode = await this.findOne(id);

    let hierarchyLevel = existingNode.hierarchy_level;

    if (dto.parent_node_id) {
      const parent = await this.prisma.organization_nodes.findUnique({
        where: { id: dto.parent_node_id },
      });

      if (!parent) {
        throw new NotFoundException('Parent node not found');
      }

      hierarchyLevel = parent.hierarchy_level + 1;
    } else {
      hierarchyLevel = 1;
    }

    const updatedNode = await this.prisma.organization_nodes.update({
      where: { id },
      data: {
        parent_node_id: dto.parent_node_id,
        node_type_id: dto.node_type_id,
        name: dto.name,
        code: dto.code,
        description: dto.description,
        hierarchy_level: hierarchyLevel,
        updated_at: new Date(),
      },
    });

    await this.auditService.log({
      userId: actor?.userId,
      username: actor?.username,
      action: 'UPDATE_ORGANIZATION_NODE',
      entityType: 'ORGANIZATION_NODE',
      entityId: updatedNode.id,
      oldValues: existingNode,
      newValues: updatedNode,
    });

    return updatedNode;
  }

  // =========================
  // TOGGLE STATUS + AUDIT
  // =========================
  async toggleStatus(
    id: string,
    actor?: { userId?: string; username?: string },
  ) {
    const node = await this.findOne(id);

    const updatedNode = await this.prisma.organization_nodes.update({
      where: { id },
      data: {
        is_active: !node.is_active,
      },
    });

    await this.auditService.log({
      userId: actor?.userId,
      username: actor?.username,
      action: updatedNode.is_active
        ? 'ACTIVATE_ORGANIZATION_NODE'
        : 'DEACTIVATE_ORGANIZATION_NODE',
      entityType: 'ORGANIZATION_NODE',
      entityId: updatedNode.id,
      oldValues: { is_active: node.is_active },
      newValues: { is_active: updatedNode.is_active },
    });

    return updatedNode;
  }
}
