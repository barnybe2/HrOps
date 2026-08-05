import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { promises as fs } from 'fs';
import { join, extname } from 'path';
import { randomUUID } from 'crypto';

import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';

const PROFILE_IMAGE_DIR =
  process.env.PROFILE_IMAGE_DIR || './uploads/profile-images';

const ALLOWED_IMAGE_MIMES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
];

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

@Injectable()
export class ProfileService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {
    this.ensureDirectories();
  }

  private async ensureDirectories() {
    try {
      await fs.mkdir(PROFILE_IMAGE_DIR, { recursive: true });
    } catch (error) {
      console.error('Failed to create profile image directory:', error);
    }
  }

  // =========================
  // GET MY PROFILE
  // =========================
  async getMyProfile(userId: string) {
    const user = await this.prisma.users.findUnique({
      where: { id: userId },
      select: {
        id: true,
        username: true,
        is_email_verified: true,
        last_login_at: true,
        created_at: true,
        roles: {
          select: { id: true, name: true, code: true },
        },
        employees: {
          select: {
            id: true,
            employee_code: true,
            manual_employee_code: true,
            first_name: true,
            middle_name: true,
            last_name: true,
            full_name: true,
            gender: true,
            birth_date: true,
            email: true,
            phone_number: true,
            national_id: true,
            address: true,
            emergency_contact_name: true,
            emergency_contact_phone: true,
            hire_date: true,
            hire_type: true,
            probation_end_date: true,
            tin_number: true,
            pension_number: true,
            profile_image_url: true,
            is_active: true,
            created_at: true,
            updated_at: true,
            positions: {
              select: {
                id: true,
                title: true,
                code: true,
                grade_level: true,
                is_managerial: true,
                is_executive: true,
                hierarchy_rank: true,
              },
            },
            employee_statuses: {
              select: { id: true, name: true, code: true },
            },
            organization_nodes: {
              select: {
                id: true,
                name: true,
                code: true,
                description: true,
                hierarchy_level: true,
                organization_node_types: {
                  select: { id: true, name: true, code: true },
                },
              },
            },
            employees: {
              select: {
                id: true,
                full_name: true,
                email: true,
                phone_number: true,
                employee_code: true,
                positions: { select: { title: true } },
              },
            },
          },
        },
      },
    });

    if (!user) throw new NotFoundException('User not found');
    if (!user.employees)
      throw new NotFoundException('No employee profile linked to this user');

    const orgChain = await this.buildOrganizationTree(
      user.employees.organization_nodes.id,
      user.employees,
    );

    return {
      user: {
        id: user.id,
        username: user.username,
        isEmailVerified: user.is_email_verified,
        lastLoginAt: user.last_login_at,
        createdAt: user.created_at,
        role: user.roles,
      },
      employee: user.employees,
      organizationChain: orgChain,
    };
  }

  // =========================
  // UPDATE PERSONAL INFO
  // =========================
  async updatePersonalInfo(
    userId: string,
    data: {
      phone_number?: string;
      address?: string;
    },
    actor: { userId?: string; username?: string },
  ) {
    const user = await this.prisma.users.findUnique({
      where: { id: userId },
      select: {
        employee_id: true,
        employees: {
          select: {
            id: true,
            phone_number: true,
            address: true,
          },
        },
      },
    });

    if (!user || !user.employees) {
      throw new NotFoundException('Employee profile not found');
    }

    const oldValues: Record<string, any> = {};
    const newValues: Record<string, any> = {};
    const updateData: Record<string, any> = { updated_at: new Date() };

    if (data.phone_number !== undefined) {
      oldValues.phone_number = user.employees.phone_number;
      newValues.phone_number = data.phone_number || null;
      updateData.phone_number = data.phone_number || null;
    }

    if (data.address !== undefined) {
      oldValues.address = user.employees.address;
      newValues.address = data.address || null;
      updateData.address = data.address || null;
    }

    const updated = await this.prisma.employees.update({
      where: { id: user.employees.id },
      data: updateData,
    });

    await this.auditService.log({
      userId: actor.userId,
      username: actor.username,
      action: 'UPDATE_PERSONAL_INFO',
      entityType: 'EMPLOYEE',
      entityId: user.employees.id,
      oldValues,
      newValues,
    });

    return { message: 'Personal information updated successfully' };
  }

  // =========================
  // UPDATE EMERGENCY CONTACT
  // =========================
  async updateEmergencyContact(
    userId: string,
    data: {
      emergency_contact_name?: string;
      emergency_contact_phone?: string;
    },
    actor: { userId?: string; username?: string },
  ) {
    const user = await this.prisma.users.findUnique({
      where: { id: userId },
      select: {
        employee_id: true,
        employees: {
          select: {
            id: true,
            emergency_contact_name: true,
            emergency_contact_phone: true,
          },
        },
      },
    });

    if (!user || !user.employees) {
      throw new NotFoundException('Employee profile not found');
    }

    const oldValues: Record<string, any> = {};
    const newValues: Record<string, any> = {};
    const updateData: Record<string, any> = { updated_at: new Date() };

    if (data.emergency_contact_name !== undefined) {
      oldValues.emergency_contact_name = user.employees.emergency_contact_name;
      newValues.emergency_contact_name = data.emergency_contact_name || null;
      updateData.emergency_contact_name = data.emergency_contact_name || null;
    }

    if (data.emergency_contact_phone !== undefined) {
      oldValues.emergency_contact_phone =
        user.employees.emergency_contact_phone;
      newValues.emergency_contact_phone = data.emergency_contact_phone || null;
      updateData.emergency_contact_phone = data.emergency_contact_phone || null;
    }

    await this.prisma.employees.update({
      where: { id: user.employees.id },
      data: updateData,
    });

    await this.auditService.log({
      userId: actor.userId,
      username: actor.username,
      action: 'UPDATE_EMERGENCY_CONTACT',
      entityType: 'EMPLOYEE',
      entityId: user.employees.id,
      oldValues,
      newValues,
    });

    return { message: 'Emergency contact updated successfully' };
  }

  // =========================
  // BUILD ORGANIZATION TREE
  // =========================
  private async buildOrganizationTree(employeeNodeId: string, employee: any) {
    const chain: any[] = [];
    let currentNodeId: string | null = employeeNodeId;

    while (currentNodeId) {
      const node = await this.prisma.organization_nodes.findUnique({
        where: { id: currentNodeId },
        select: {
          id: true,
          name: true,
          code: true,
          description: true,
          hierarchy_level: true,
          parent_node_id: true,
          is_active: true,
          organization_node_types: {
            select: { id: true, name: true, code: true },
          },
        },
      });

      if (!node || !node.is_active) break;

      let siblingCount = 0;
      if (node.parent_node_id) {
        siblingCount = await this.prisma.organization_nodes.count({
          where: {
            parent_node_id: node.parent_node_id,
            is_active: true,
            id: { not: node.id },
          },
        });
      }

      const childCount = await this.prisma.organization_nodes.count({
        where: { parent_node_id: node.id, is_active: true },
      });

      chain.unshift({
        id: node.id,
        name: node.name,
        code: node.code,
        description: node.description,
        hierarchyLevel: node.hierarchy_level,
        isEmployeeNode: node.id === employeeNodeId,
        isPositionNode: false,
        nodeType: node.organization_node_types,
        siblingCount,
        childCount,
        employeeName: null,
        positionTitle: null,
        gradeLevel: null,
        isManagerial: false,
      });

      currentNodeId = node.parent_node_id;
    }

    const positionPeerCount = await this.prisma.employees.count({
      where: {
        organization_node_id: employeeNodeId,
        current_position_id: employee.positions.id,
        is_active: true,
        id: { not: employee.id },
      },
    });

    chain.push({
      id: `position_${employee.id}`,
      name: employee.positions.title,
      code: employee.positions.code,
      description:
        employee.full_name || `${employee.first_name} ${employee.last_name}`,
      hierarchyLevel:
        (chain.length > 0 ? chain[chain.length - 1].hierarchyLevel : 0) + 1,
      isEmployeeNode: false,
      isPositionNode: true,
      nodeType: { id: 'position', name: 'Current Position', code: 'POSITION' },
      siblingCount: positionPeerCount,
      childCount: 0,
      employeeName:
        employee.full_name || `${employee.first_name} ${employee.last_name}`,
      positionTitle: employee.positions.title,
      gradeLevel: employee.positions.grade_level,
      isManagerial: employee.positions.is_managerial,
    });

    return chain;
  }

  // =========================
  // UPLOAD / CHANGE PROFILE IMAGE
  // =========================
  async uploadProfileImage(
    userId: string,
    file: Express.Multer.File,
    actor: { userId?: string; username?: string },
  ) {
    if (!file) throw new BadRequestException('No image file provided');
    if (!ALLOWED_IMAGE_MIMES.includes(file.mimetype))
      throw new BadRequestException(
        'Invalid file type. Please upload a JPEG, PNG, or WebP image.',
      );
    if (file.size > MAX_IMAGE_SIZE)
      throw new BadRequestException(
        `Image exceeds the ${MAX_IMAGE_SIZE / (1024 * 1024)}MB size limit.`,
      );

    const user = await this.prisma.users.findUnique({
      where: { id: userId },
      select: {
        employee_id: true,
        employees: { select: { id: true, profile_image_url: true } },
      },
    });

    if (!user || !user.employees)
      throw new NotFoundException('Employee profile not found');

    const employee = user.employees;

    if (employee.profile_image_url) {
      try {
        await fs.unlink(join(PROFILE_IMAGE_DIR, employee.profile_image_url));
      } catch {}
    }

    const ext = extname(file.originalname).toLowerCase() || '.jpg';
    const fileName = `profile_${employee.id}_${Date.now()}_${randomUUID().slice(0, 8)}${ext}`;

    try {
      await fs.writeFile(join(PROFILE_IMAGE_DIR, fileName), file.buffer);
    } catch {
      throw new BadRequestException('Failed to save image. Please try again.');
    }

    await this.prisma.employees.update({
      where: { id: employee.id },
      data: { profile_image_url: fileName, updated_at: new Date() },
    });

    await this.auditService.log({
      userId: actor.userId,
      username: actor.username,
      action: employee.profile_image_url
        ? 'UPDATE_PROFILE_IMAGE'
        : 'UPLOAD_PROFILE_IMAGE',
      entityType: 'EMPLOYEE',
      entityId: employee.id,
      oldValues: { profile_image_url: employee.profile_image_url },
      newValues: { profile_image_url: fileName },
    });

    return {
      message: 'Profile image updated successfully',
      profileImageUrl: fileName,
    };
  }

  // =========================
  // REMOVE PROFILE IMAGE
  // =========================
  async removeProfileImage(
    userId: string,
    actor: { userId?: string; username?: string },
  ) {
    const user = await this.prisma.users.findUnique({
      where: { id: userId },
      select: {
        employee_id: true,
        employees: { select: { id: true, profile_image_url: true } },
      },
    });

    if (!user || !user.employees)
      throw new NotFoundException('Employee profile not found');
    if (!user.employees.profile_image_url)
      throw new BadRequestException('No profile image to remove');

    try {
      await fs.unlink(
        join(PROFILE_IMAGE_DIR, user.employees.profile_image_url),
      );
    } catch {}

    await this.prisma.employees.update({
      where: { id: user.employees.id },
      data: { profile_image_url: null, updated_at: new Date() },
    });

    await this.auditService.log({
      userId: actor.userId,
      username: actor.username,
      action: 'REMOVE_PROFILE_IMAGE',
      entityType: 'EMPLOYEE',
      entityId: user.employees.id,
      oldValues: { profile_image_url: user.employees.profile_image_url },
      newValues: { profile_image_url: null },
    });

    return { message: 'Profile image removed successfully' };
  }

  // =========================
  // READ PROFILE IMAGE FILE
  // =========================
  async readProfileImage(
    fileName: string,
  ): Promise<{ buffer: Buffer; mimeType: string }> {
    try {
      const buffer = await fs.readFile(join(PROFILE_IMAGE_DIR, fileName));
      const ext = extname(fileName).toLowerCase().replace('.', '');
      let mimeType = 'image/jpeg';
      if (ext === 'png') mimeType = 'image/png';
      else if (ext === 'webp') mimeType = 'image/webp';
      return { buffer, mimeType };
    } catch {
      throw new NotFoundException('Profile image not found');
    }
  }
}
