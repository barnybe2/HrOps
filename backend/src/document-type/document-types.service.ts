import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { CreateDocumentTypeDto } from './dto/create-document-type.dto';
import { UpdateDocumentTypeDto } from './dto/update-document-type.dto';

@Injectable()
export class DocumentTypesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  async findAll(includeInactive = false) {
    return this.prisma.document_types.findMany({
      where: includeInactive ? {} : { is_active: true },
      orderBy: { name: 'asc' },
    });
  }

  async findOne(id: string) {
    const documentType = await this.prisma.document_types.findUnique({
      where: { id },
    });

    if (!documentType) {
      throw new NotFoundException('Document type not found');
    }

    return documentType;
  }

  async create(
    dto: CreateDocumentTypeDto,
    actor?: { userId?: string; username?: string },
  ) {
    const existing = await this.prisma.document_types.findFirst({
      where: {
        OR: [{ name: dto.name }, { code: dto.code }],
      },
    });

    if (existing) {
      throw new ConflictException(
        'Document type with this name or code already exists',
      );
    }

    const documentType = await this.prisma.document_types.create({
      data: {
        name: dto.name,
        code: dto.code.toUpperCase().replace(/\s+/g, '_'),
        description: dto.description || null,
        is_mandatory: dto.is_mandatory || false,
        is_active: true,
      },
    });

    await this.auditService.log({
      userId: actor?.userId,
      username: actor?.username,
      action: 'CREATE_DOCUMENT_TYPE',
      entityType: 'DOCUMENT_TYPE',
      entityId: documentType.id,
      newValues: documentType,
    });

    return documentType;
  }

  async update(
    id: string,
    dto: UpdateDocumentTypeDto,
    actor?: { userId?: string; username?: string },
  ) {
    const existingDocType = await this.prisma.document_types.findUnique({
      where: { id },
    });

    if (!existingDocType) {
      throw new NotFoundException('Document type not found');
    }

    if (dto.name || dto.code) {
      const duplicate = await this.prisma.document_types.findFirst({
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
          'Document type with this name or code already exists',
        );
      }
    }

    const updatedDocType = await this.prisma.document_types.update({
      where: { id },
      data: {
        ...(dto.name !== undefined && { name: dto.name }),
        ...(dto.code !== undefined && {
          code: dto.code.toUpperCase().replace(/\s+/g, '_'),
        }),
        ...(dto.description !== undefined && {
          description: dto.description || null,
        }),
        ...(dto.is_mandatory !== undefined && {
          is_mandatory: dto.is_mandatory,
        }),
      },
    });

    await this.auditService.log({
      userId: actor?.userId,
      username: actor?.username,
      action: 'UPDATE_DOCUMENT_TYPE',
      entityType: 'DOCUMENT_TYPE',
      entityId: updatedDocType.id,
      oldValues: existingDocType,
      newValues: updatedDocType,
    });

    return updatedDocType;
  }

  async activate(id: string, actor?: { userId?: string; username?: string }) {
    const documentType = await this.prisma.document_types.findUnique({
      where: { id },
    });

    if (!documentType) {
      throw new NotFoundException('Document type not found');
    }

    const updatedDocType = await this.prisma.document_types.update({
      where: { id },
      data: { is_active: true },
    });

    await this.auditService.log({
      userId: actor?.userId,
      username: actor?.username,
      action: 'ACTIVATE_DOCUMENT_TYPE',
      entityType: 'DOCUMENT_TYPE',
      entityId: updatedDocType.id,
      oldValues: { is_active: documentType.is_active },
      newValues: { is_active: true },
    });

    return updatedDocType;
  }

  async deactivate(id: string, actor?: { userId?: string; username?: string }) {
    const documentType = await this.prisma.document_types.findUnique({
      where: { id },
    });

    if (!documentType) {
      throw new NotFoundException('Document type not found');
    }

    const updatedDocType = await this.prisma.document_types.update({
      where: { id },
      data: { is_active: false },
    });

    await this.auditService.log({
      userId: actor?.userId,
      username: actor?.username,
      action: 'DEACTIVATE_DOCUMENT_TYPE',
      entityType: 'DOCUMENT_TYPE',
      entityId: updatedDocType.id,
      oldValues: { is_active: documentType.is_active },
      newValues: { is_active: false },
    });

    return updatedDocType;
  }

  async toggleStatus(
    id: string,
    actor?: { userId?: string; username?: string },
  ) {
    const documentType = await this.prisma.document_types.findUnique({
      where: { id },
    });

    if (!documentType) {
      throw new NotFoundException('Document type not found');
    }

    const updatedDocType = await this.prisma.document_types.update({
      where: { id },
      data: { is_active: !documentType.is_active },
    });

    await this.auditService.log({
      userId: actor?.userId,
      username: actor?.username,
      action: updatedDocType.is_active
        ? 'ACTIVATE_DOCUMENT_TYPE'
        : 'DEACTIVATE_DOCUMENT_TYPE',
      entityType: 'DOCUMENT_TYPE',
      entityId: updatedDocType.id,
      oldValues: { is_active: documentType.is_active },
      newValues: { is_active: updatedDocType.is_active },
    });

    return updatedDocType;
  }
}
