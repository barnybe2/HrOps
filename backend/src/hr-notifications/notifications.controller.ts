import {
  Controller,
  Get,
  Patch,
  Delete,
  Param,
  Query,
  UseGuards,
  Req,
  UnauthorizedException,
} from '@nestjs/common';

import type { Request } from 'express';

import { NotificationsService } from './notifications.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('notifications')
@UseGuards(JwtAuthGuard)
export class NotificationsController {
  constructor(private readonly service: NotificationsService) {}

  // =========================
  // FIX: Extract user ID safely from JWT
  // Tries multiple field names since JWT strategies vary
  // =========================
  private extractUserId(req: Request): string {
    const user = req.user as any;

    const userId = user?.sub || user?.id || user?.userId || user?.user_id;

    if (!userId) {
      console.error(
        '[Notifications] Cannot extract user ID from JWT. req.user:',
        JSON.stringify(user),
      );
      throw new UnauthorizedException('User ID not found in token');
    }

    return userId;
  }

  @Get()
  getMyNotifications(@Req() req: Request, @Query('limit') limit?: string) {
    const userId = this.extractUserId(req);
    return this.service.getMyNotifications(
      userId,
      limit ? parseInt(limit) : 20,
    );
  }

  @Get('unread-count')
  getUnreadCount(@Req() req: Request) {
    const userId = this.extractUserId(req);
    return this.service.getUnreadCount(userId);
  }

  @Patch('read-all')
  markAllAsRead(@Req() req: Request) {
    const userId = this.extractUserId(req);
    return this.service.markAllAsRead(userId);
  }

  @Patch(':id/read')
  markAsRead(@Param('id') id: string, @Req() req: Request) {
    const userId = this.extractUserId(req);
    return this.service.markAsRead(id, userId);
  }

  @Delete(':id')
  delete(@Param('id') id: string, @Req() req: Request) {
    const userId = this.extractUserId(req);
    return this.service.delete(id, userId);
  }
}
