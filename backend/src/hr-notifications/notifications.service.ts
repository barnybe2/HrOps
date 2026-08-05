import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class NotificationsService {
  constructor(private readonly prisma: PrismaService) {}

  // =========================
  // SEND NOTIFICATION TO A SPECIFIC USER (by user_id)
  // =========================
  async sendToUser(data: {
    recipientUserId: string;
    title: string;
    message: string;
    type?: string;
    link?: string | null;
    entityType?: string;
    entityId?: string;
  }) {
    try {
      return await this.prisma.notifications.create({
        data: {
          recipient_id: data.recipientUserId,
          recipient_type: 'USER',
          title: data.title,
          message: data.message,
          type: data.type || 'INFO',
          link: data.link ?? null,
          entity_type: data.entityType || null,
          entity_id: data.entityId || null,
          is_read: false,
          is_active: true,
        },
      });
    } catch (error) {
      console.error('Failed to send notification to user:', error);
      return null;
    }
  }

  // =========================
  // SEND ONLY TO HR_ADMIN ROLE
  // =========================
  async sendToHrAdminOnly(data: {
    title: string;
    message: string;
    type?: string;
    link?: string | null;
    entityType?: string;
    entityId?: string;
  }) {
    try {
      const hrAdminRole = await this.prisma.roles.findFirst({
        where: {
          code: 'HR_ADMIN',
          is_active: true,
        },
        select: { id: true },
      });

      if (!hrAdminRole) {
        console.warn('[Notification] HR_ADMIN role not found');
        return { count: 0 };
      }

      const hrAdminUsers = await this.prisma.users.findMany({
        where: {
          is_active: true,
          role_id: hrAdminRole.id,
        },
        select: { id: true, username: true },
      });

      if (hrAdminUsers.length === 0) {
        console.warn('[Notification] No active HR_ADMIN users found');
        return { count: 0 };
      }

      console.log(
        `[Notification] Sending to ${hrAdminUsers.length} HR_ADMIN user(s):`,
        hrAdminUsers.map((u) => u.username),
      );

      const result = await this.prisma.notifications.createMany({
        data: hrAdminUsers.map((user) => ({
          recipient_id: user.id,
          recipient_type: 'ROLE',
          role_code: 'HR_ADMIN',
          title: data.title,
          message: data.message,
          type: data.type || 'ACTION_REQUIRED',
          link: data.link ?? null,
          entity_type: data.entityType || null,
          entity_id: data.entityId || null,
          is_read: false,
          is_active: true,
        })),
      });

      console.log(
        `[Notification] Created ${result.count} notification(s) for HR_ADMIN`,
      );
      return result;
    } catch (error) {
      console.error('[Notification] Failed to send to HR_ADMIN:', error);
      return { count: 0 };
    }
  }

  // =========================
  // SEND TO ROLE (Generic)
  // =========================
  async sendToRole(data: {
    roleCode: string;
    title: string;
    message: string;
    type?: string;
    link?: string | null;
    entityType?: string;
    entityId?: string;
  }) {
    try {
      const role = await this.prisma.roles.findFirst({
        where: {
          code: data.roleCode,
          is_active: true,
        },
        select: { id: true },
      });

      if (!role) {
        console.warn(`[Notification] Role not found: ${data.roleCode}`);
        return { count: 0 };
      }

      const users = await this.prisma.users.findMany({
        where: {
          is_active: true,
          role_id: role.id,
        },
        select: { id: true, username: true },
      });

      if (users.length === 0) {
        console.warn(`[Notification] No users with role: ${data.roleCode}`);
        return { count: 0 };
      }

      console.log(
        `[Notification] Sending to ${users.length} ${data.roleCode} user(s):`,
        users.map((u) => u.username),
      );

      const result = await this.prisma.notifications.createMany({
        data: users.map((user) => ({
          recipient_id: user.id,
          recipient_type: 'ROLE',
          role_code: data.roleCode,
          title: data.title,
          message: data.message,
          type: data.type || 'INFO',
          link: data.link ?? null,
          entity_type: data.entityType || null,
          entity_id: data.entityId || null,
          is_read: false,
          is_active: true,
        })),
      });

      return result;
    } catch (error) {
      console.error(
        `[Notification] Failed to send to role ${data.roleCode}:`,
        error,
      );
      return { count: 0 };
    }
  }

  // =========================
  // SEND NOTIFICATION TO EMPLOYEE (by employee_id)
  // =========================
  async sendToEmployee(data: {
    employeeId: string;
    title: string;
    message: string;
    type?: string;
    link?: string | null;
    entityType?: string;
    entityId?: string;
  }) {
    try {
      const user = await this.prisma.users.findFirst({
        where: {
          employee_id: data.employeeId,
          is_active: true,
        },
        select: { id: true, username: true },
      });

      if (!user) {
        console.warn(`[Notification] No user for employee: ${data.employeeId}`);
        return null;
      }

      console.log(`[Notification] Sending to employee user: ${user.username}`);

      return await this.sendToUser({
        recipientUserId: user.id,
        title: data.title,
        message: data.message,
        type: data.type,
        link: data.link,
        entityType: data.entityType,
        entityId: data.entityId,
      });
    } catch (error) {
      console.error('[Notification] Failed to send to employee:', error);
      return null;
    }
  }

  // =========================
  // SEND TO POSITION (by position code)
  // Finds all users whose linked employee holds the given position code.
  // Optionally restrict to a specific role code (e.g. 'HR_ADMIN').
  //
  // Chain:
  //   users → employees (via employee_id)
  //         → positions (via current_position_id)
  //         → where positions.code = positionCode
  //
  // For HR Head: positionCode = 'HHC', roleCode = 'HR_ADMIN'
  // =========================
  async sendToPosition(data: {
    positionCode: string;
    roleCode?: string; // optional: further filter by auth role
    title: string;
    message: string;
    type?: string;
    link?: string | null;
    entityType?: string;
    entityId?: string;
  }) {
    try {
      // 1. Resolve role_id if roleCode filter is provided
      let roleId: string | undefined;
      if (data.roleCode) {
        const role = await this.prisma.roles.findFirst({
          where: { code: data.roleCode, is_active: true },
          select: { id: true },
        });
        if (!role) {
          console.warn(
            `[Notification] sendToPosition — role not found: ${data.roleCode}`,
          );
          return { count: 0 };
        }
        roleId = role.id;
      }

      // 2. Find all active users whose employee holds the given position code
      //    users → employees → positions (current_position_id → positions.code)
      const users = await this.prisma.users.findMany({
        where: {
          is_active: true,
          ...(roleId ? { role_id: roleId } : {}),
          employees: {
            is_active: true,
            positions: {
              code: data.positionCode,
              is_active: true,
            },
          },
        },
        select: { id: true, username: true },
      });

      if (users.length === 0) {
        console.warn(
          `[Notification] No users found for position code: ${data.positionCode}` +
            (data.roleCode ? ` with role: ${data.roleCode}` : ''),
        );
        return { count: 0 };
      }

      console.log(
        `[Notification] Sending to ${users.length} user(s) with position "${data.positionCode}":`,
        users.map((u) => u.username),
      );

      // 3. Create notifications for each matched user
      const result = await this.prisma.notifications.createMany({
        data: users.map((user) => ({
          recipient_id: user.id,
          recipient_type: 'POSITION',
          role_code: data.roleCode ?? null,
          title: data.title,
          message: data.message,
          type: data.type || 'ACTION_REQUIRED',
          link: data.link ?? null,
          entity_type: data.entityType || null,
          entity_id: data.entityId || null,
          is_read: false,
          is_active: true,
        })),
      });

      console.log(
        `[Notification] Created ${result.count} notification(s) for position "${data.positionCode}"`,
      );
      return result;
    } catch (error) {
      console.error(
        `[Notification] Failed to send to position ${data.positionCode}:`,
        error,
      );
      return { count: 0 };
    }
  }

  // =========================
  // GET MY NOTIFICATIONS
  // =========================
  async getMyNotifications(userId: string, limit = 20) {
    if (!userId || userId.trim() === '') {
      console.error(
        '[Notification] getMyNotifications called with empty userId!',
      );
      throw new BadRequestException('User ID is required');
    }

    console.log(`[Notification] Fetching notifications for user: ${userId}`);

    const notifications = await this.prisma.notifications.findMany({
      where: {
        recipient_id: userId,
        is_active: true,
      },
      orderBy: { created_at: 'desc' },
      take: limit,
    });

    console.log(
      `[Notification] Found ${notifications.length} notifications for user: ${userId}`,
    );

    return notifications;
  }

  // =========================
  // GET UNREAD COUNT
  // =========================
  async getUnreadCount(userId: string) {
    if (!userId || userId.trim() === '') {
      console.error('[Notification] getUnreadCount called with empty userId!');
      throw new BadRequestException('User ID is required');
    }

    const count = await this.prisma.notifications.count({
      where: {
        recipient_id: userId,
        is_read: false,
        is_active: true,
      },
    });

    return { count };
  }

  // =========================
  // MARK AS READ
  // =========================
  async markAsRead(id: string, userId: string) {
    if (!userId || userId.trim() === '') {
      throw new BadRequestException('User ID is required');
    }

    const notification = await this.prisma.notifications.findFirst({
      where: { id, recipient_id: userId },
    });

    if (!notification) {
      throw new NotFoundException('Notification not found');
    }

    return this.prisma.notifications.update({
      where: { id },
      data: {
        is_read: true,
        read_at: new Date(),
      },
    });
  }

  // =========================
  // MARK ALL AS READ
  // =========================
  async markAllAsRead(userId: string) {
    if (!userId || userId.trim() === '') {
      throw new BadRequestException('User ID is required');
    }

    return this.prisma.notifications.updateMany({
      where: {
        recipient_id: userId,
        is_read: false,
        is_active: true,
      },
      data: {
        is_read: true,
        read_at: new Date(),
      },
    });
  }

  // =========================
  // DELETE NOTIFICATION
  // =========================
  async delete(id: string, userId: string) {
    if (!userId || userId.trim() === '') {
      throw new BadRequestException('User ID is required');
    }

    const notification = await this.prisma.notifications.findFirst({
      where: { id, recipient_id: userId },
    });

    if (!notification) {
      throw new NotFoundException('Notification not found');
    }

    return this.prisma.notifications.update({
      where: { id },
      data: { is_active: false },
    });
  }
}
