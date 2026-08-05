import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { CreateServiceTypeDto } from './dto/create-service-type.dto';
import { UpdateServiceTypeDto } from './dto/update-service-type.dto';

@Injectable()
export class ServiceTypesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  // =========================
  // GET ALL SERVICE TYPES
  // =========================
  async findAll(includeInactive = false) {
    return this.prisma.service_types.findMany({
      where: includeInactive ? {} : { is_active: true },
      include: {
        document_templates: {
          where: { is_active: true },
          select: {
            id: true,
            template_name: true,
            template_code: true,
            is_default: true,
          },
        },
        _count: {
          select: {
            service_requests: true,
          },
        },
      },
      orderBy: { name: 'asc' },
    });
  }

  // =========================
  // GET AVAILABLE SERVICES FOR EMPLOYEES
  // Returns all active service types (with or without templates)
  // =========================
  async findAvailableForEmployees() {
    return this.prisma.service_types.findMany({
      where: {
        is_active: true,
      },
      include: {
        document_templates: {
          where: { is_active: true, is_default: true },
          select: {
            id: true,
            template_name: true,
            template_code: true,
          },
          take: 1,
        },
      },
      orderBy: { name: 'asc' },
    });
  }

  // =========================
  // GET ONE SERVICE TYPE
  // =========================
  async findOne(id: string) {
    const serviceType = await this.prisma.service_types.findUnique({
      where: { id },
      include: {
        document_templates: {
          where: { is_active: true },
          orderBy: { version_number: 'desc' },
        },
        _count: {
          select: {
            service_requests: true,
          },
        },
      },
    });

    if (!serviceType) {
      throw new NotFoundException('Service type not found');
    }

    return serviceType;
  }

  // =========================
  // CREATE SERVICE TYPE
  // =========================
  async create(
    dto: CreateServiceTypeDto,
    actor: { userId?: string; username?: string; employeeId?: string },
  ) {
    // Check for duplicate name or code
    const existing = await this.prisma.service_types.findFirst({
      where: {
        OR: [{ name: dto.name }, { code: dto.code }],
      },
    });

    if (existing) {
      throw new ConflictException(
        existing.name === dto.name
          ? 'Service type with this name already exists'
          : 'Service type with this code already exists',
      );
    }

    const serviceType = await this.prisma.service_types.create({
      data: {
        name: dto.name,
        code: dto.code.toUpperCase(),
        description: dto.description,
        requires_approval: dto.requires_approval ?? true,
        auto_generate: dto.auto_generate ?? false,
        requires_hr_function_head_approval:
          dto.requires_hr_function_head_approval ?? false,
        allow_multiple_active_requests:
          dto.allow_multiple_active_requests ?? true,
        requires_previous_revocation: dto.requires_previous_revocation ?? false,
        validity_period_days: dto.validity_period_days,
        is_active: dto.is_active ?? true,
      },
    });

    await this.auditService.log({
      userId: actor.userId,
      username: actor.username,
      action: 'CREATE_SERVICE_TYPE',
      entityType: 'SERVICE_TYPE',
      entityId: serviceType.id,
      newValues: dto,
    });

    return serviceType;
  }

  // =========================
  // UPDATE SERVICE TYPE
  // =========================
  async update(
    id: string,
    dto: UpdateServiceTypeDto,
    actor: { userId?: string; username?: string },
  ) {
    const existing = await this.prisma.service_types.findUnique({
      where: { id },
    });

    if (!existing) {
      throw new NotFoundException('Service type not found');
    }

    // Check for duplicate name or code if changing
    if (dto.name || dto.code) {
      const duplicate = await this.prisma.service_types.findFirst({
        where: {
          id: { not: id },
          OR: [
            ...(dto.name ? [{ name: dto.name }] : []),
            ...(dto.code ? [{ code: dto.code }] : []),
          ],
        },
      });

      if (duplicate) {
        throw new ConflictException(
          duplicate.name === dto.name
            ? 'Service type with this name already exists'
            : 'Service type with this code already exists',
        );
      }
    }

    const updated = await this.prisma.service_types.update({
      where: { id },
      data: {
        ...dto,
        code: dto.code?.toUpperCase(),
      },
    });

    await this.auditService.log({
      userId: actor.userId,
      username: actor.username,
      action: 'UPDATE_SERVICE_TYPE',
      entityType: 'SERVICE_TYPE',
      entityId: id,
      oldValues: existing,
      newValues: dto,
    });

    return updated;
  }

  // =========================
  // DELETE (SOFT) SERVICE TYPE
  // =========================
  async delete(id: string, actor: { userId?: string; username?: string }) {
    const existing = await this.prisma.service_types.findUnique({
      where: { id },
    });

    if (!existing) {
      throw new NotFoundException('Service type not found');
    }

    const updated = await this.prisma.service_types.update({
      where: { id },
      data: { is_active: false },
    });

    await this.auditService.log({
      userId: actor.userId,
      username: actor.username,
      action: 'DELETE_SERVICE_TYPE',
      entityType: 'SERVICE_TYPE',
      entityId: id,
      oldValues: { is_active: true },
      newValues: { is_active: false },
    });

    return updated;
  }

  // =========================
  // GET STATISTICS
  // =========================
  async getStatistics() {
    const [total, active, withTemplates, requestsCount] = await Promise.all([
      this.prisma.service_types.count(),
      this.prisma.service_types.count({ where: { is_active: true } }),
      this.prisma.service_types.count({
        where: {
          is_active: true,
          document_templates: { some: { is_active: true } },
        },
      }),
      this.prisma.service_requests.count(),
    ]);

    return {
      total,
      active,
      inactive: total - active,
      withTemplates,
      totalRequests: requestsCount,
    };
  }
}
