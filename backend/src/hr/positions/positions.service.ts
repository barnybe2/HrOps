import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';

import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../../audit/audit.service';
import { CreatePositionDto } from './dto/create-postions.dto';
import { UpdatePositionDto } from './dto/update-postions.dto';

@Injectable()
export class PositionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  // =========================
  // EXCLUDED POSITION TITLES
  // =========================
  private readonly EXCLUDED_POSITIONS = [
    'ADMINISTRATOR',
    'SYSTEM ADMIN',
    'SYSTEM Administrator',
    'ADMIN',
  ];

  // =========================
  // FILLER WORDS TO SKIP
  // =========================
  private readonly FILLER_WORDS = [
    'of',
    'the',
    'and',
    'in',
    'for',
    'a',
    'an',
    'to',
    'at',
    'by',
    'on',
    'with',
  ];

  // =========================
  // GENERATE ABBREVIATION CODE FROM TITLE
  // =========================
  private generateAbbreviation(title: string): string {
    const cleaned = title.trim().replace(/[^a-zA-Z\s]/g, '');
    const words = cleaned
      .split(/\s+/)
      .filter((w) => w.length > 0)
      .filter((w) => !this.FILLER_WORDS.includes(w.toLowerCase()));

    if (words.length === 0) return '';

    let abbreviation = '';

    if (words.length === 1) {
      // Single word: take first 3 characters
      // e.g., "Manager" → "MAN", "Director" → "DIR"
      abbreviation = words[0].substring(0, 3).toUpperCase();
    } else if (words.length === 2) {
      // Two words: first 2 chars of word1 + first char of word2
      // e.g., "Software Engineer" → "SWE", "Human Resources" → "HUR"
      abbreviation = (
        words[0].substring(0, 2) + words[1].substring(0, 1)
      ).toUpperCase();
    } else {
      // Three or more words: first letter of each word
      // e.g., "Chief Executive Officer" → "CEO"
      abbreviation = words
        .map((w) => w.charAt(0))
        .join('')
        .toUpperCase();
    }

    return abbreviation;
  }

  // =========================
  // ENSURE UNIQUE CODE
  // =========================
  private async ensureUniqueCode(
    baseCode: string,
    excludeId?: string,
  ): Promise<string> {
    let code = baseCode;
    let suffix = 1;

    while (true) {
      const existing = await this.prisma.positions.findUnique({
        where: { code },
      });

      // No conflict, or the conflict is with the same record we're updating
      if (!existing || (excludeId && existing.id === excludeId)) {
        return code;
      }

      // Append a numeric suffix to resolve conflict
      code = `${baseCode}${suffix}`;
      suffix++;

      // Safety: prevent infinite loop
      if (suffix > 99) {
        return `${baseCode}_${Date.now().toString(36).toUpperCase().slice(-4)}`;
      }
    }
  }

  // =========================
  // FIND ALL POSITIONS
  // =========================
  async findAll() {
    const positions = await this.prisma.positions.findMany({
      where: {
        NOT: {
          OR: [
            { title: { in: this.EXCLUDED_POSITIONS, mode: 'insensitive' } },
            {
              code: {
                in: ['ADMIN', 'SYS_ADMIN', 'SYSTEM_ADMIN'],
                mode: 'insensitive',
              },
            },
          ],
        },
      },
      orderBy: {
        hierarchy_rank: 'asc',
      },
      include: {
        _count: {
          select: {
            employees: true,
          },
        },
      },
    });

    return positions.map((position) => ({
      ...position,
      current_headcount: position._count.employees,
      _count: undefined,
    }));
  }

  // =========================
  // FIND ONE POSITION
  // =========================
  async findOne(id: string) {
    const position = await this.prisma.positions.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            employees: true,
          },
        },
      },
    });

    if (!position) {
      throw new NotFoundException('Position not found');
    }

    return {
      ...position,
      current_headcount: position._count.employees,
      _count: undefined,
    };
  }

  // =========================
  // CREATE POSITION + AUDIT
  // =========================
  async create(
    dto: CreatePositionDto,
    actor?: { userId?: string; username?: string },
  ) {
    // Check for existing position with same title
    const existingTitle = await this.prisma.positions.findUnique({
      where: { title: dto.title },
    });

    if (existingTitle) {
      throw new ConflictException('Position with this title already exists');
    }

    // Auto-generate code from title
    const baseCode = this.generateAbbreviation(dto.title);
    const uniqueCode = await this.ensureUniqueCode(baseCode);

    const position = await this.prisma.positions.create({
      data: {
        title: dto.title,
        code: uniqueCode,
        description: dto.description || null,
        hierarchy_rank: dto.hierarchy_rank,
        grade_level: dto.grade_level || null,
        is_managerial: dto.is_managerial ?? false,
        is_executive: dto.is_executive ?? false,
        allowed_headcount: dto.allowed_headcount ?? 1,
      },
    });

    await this.auditService.log({
      userId: actor?.userId,
      username: actor?.username,
      action: 'CREATE_POSITION',
      entityType: 'POSITION',
      entityId: position.id,
      newValues: position,
    });

    return position;
  }

  // =========================
  // UPDATE POSITION + AUDIT
  // =========================
  async update(
    id: string,
    dto: UpdatePositionDto,
    actor?: { userId?: string; username?: string },
  ) {
    const existingPosition = await this.prisma.positions.findUnique({
      where: { id },
    });

    if (!existingPosition) {
      throw new NotFoundException('Position not found');
    }

    // Check for duplicate title (excluding current position)
    if (dto.title && dto.title !== existingPosition.title) {
      const duplicateTitle = await this.prisma.positions.findUnique({
        where: { title: dto.title },
      });

      if (duplicateTitle) {
        throw new ConflictException('Position with this title already exists');
      }
    }

    // Re-generate code if title changed
    let newCode = existingPosition.code;
    if (dto.title && dto.title !== existingPosition.title) {
      const baseCode = this.generateAbbreviation(dto.title);
      newCode = await this.ensureUniqueCode(baseCode, id);
    }

    const updatedPosition = await this.prisma.positions.update({
      where: { id },
      data: {
        ...(dto.title !== undefined && { title: dto.title }),
        code: newCode,
        ...(dto.description !== undefined && {
          description: dto.description || null,
        }),
        ...(dto.hierarchy_rank !== undefined && {
          hierarchy_rank: dto.hierarchy_rank,
        }),
        ...(dto.grade_level !== undefined && {
          grade_level: dto.grade_level || null,
        }),
        ...(dto.is_managerial !== undefined && {
          is_managerial: dto.is_managerial,
        }),
        ...(dto.is_executive !== undefined && {
          is_executive: dto.is_executive,
        }),
        ...(dto.allowed_headcount !== undefined && {
          allowed_headcount: dto.allowed_headcount,
        }),
        updated_at: new Date(),
      },
    });

    await this.auditService.log({
      userId: actor?.userId,
      username: actor?.username,
      action: 'UPDATE_POSITION',
      entityType: 'POSITION',
      entityId: updatedPosition.id,
      oldValues: existingPosition,
      newValues: updatedPosition,
    });

    return updatedPosition;
  }

  // =========================
  // TOGGLE STATUS + AUDIT
  // =========================
  async toggleStatus(
    id: string,
    actor?: { userId?: string; username?: string },
  ) {
    const position = await this.prisma.positions.findUnique({
      where: { id },
    });

    if (!position) {
      throw new NotFoundException('Position not found');
    }

    const updatedPosition = await this.prisma.positions.update({
      where: { id },
      data: {
        is_active: !position.is_active,
        updated_at: new Date(),
      },
    });

    await this.auditService.log({
      userId: actor?.userId,
      username: actor?.username,
      action: updatedPosition.is_active
        ? 'ACTIVATE_POSITION'
        : 'DEACTIVATE_POSITION',
      entityType: 'POSITION',
      entityId: updatedPosition.id,
      oldValues: { is_active: position.is_active },
      newValues: { is_active: updatedPosition.is_active },
    });

    return updatedPosition;
  }

  // =========================
  // ACTIVATE POSITION + AUDIT
  // =========================
  async activate(id: string, actor?: { userId?: string; username?: string }) {
    const position = await this.prisma.positions.findUnique({
      where: { id },
    });

    if (!position) {
      throw new NotFoundException('Position not found');
    }

    const updatedPosition = await this.prisma.positions.update({
      where: { id },
      data: {
        is_active: true,
        updated_at: new Date(),
      },
    });

    await this.auditService.log({
      userId: actor?.userId,
      username: actor?.username,
      action: 'ACTIVATE_POSITION',
      entityType: 'POSITION',
      entityId: updatedPosition.id,
      oldValues: { is_active: position.is_active },
      newValues: { is_active: true },
    });

    return updatedPosition;
  }

  // =========================
  // DEACTIVATE POSITION + AUDIT
  // =========================
  async deactivate(id: string, actor?: { userId?: string; username?: string }) {
    const position = await this.prisma.positions.findUnique({
      where: { id },
    });

    if (!position) {
      throw new NotFoundException('Position not found');
    }

    const updatedPosition = await this.prisma.positions.update({
      where: { id },
      data: {
        is_active: false,
        updated_at: new Date(),
      },
    });

    await this.auditService.log({
      userId: actor?.userId,
      username: actor?.username,
      action: 'DEACTIVATE_POSITION',
      entityType: 'POSITION',
      entityId: updatedPosition.id,
      oldValues: { is_active: position.is_active },
      newValues: { is_active: false },
    });

    return updatedPosition;
  }
}
