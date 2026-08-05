import {
  Body,
  Controller,
  Get,
  Post,
  Param,
  Patch,
  Delete,
  Query,
  Res,
  UseGuards,
  HttpCode,
  HttpStatus,
  ParseIntPipe,
  DefaultValuePipe,
  ParseUUIDPipe,
} from '@nestjs/common';
import express from 'express';
import { UsersService } from './users.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { RequirePermissions } from '../auth/decorators/permissions.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { AssignRoleDto } from './dto/assign-role.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import type { AuthUser } from '../auth/interfaces/auth.interfaces';
import type { UserStatus, UserDateRange } from './users.types';

@Controller('users')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  // =========================
  // STATIC ROUTES FIRST
  // =========================

  @Get()
  @RequirePermissions('VIEW_USERS')
  async findAll(
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(20), ParseIntPipe) limit: number,
    @Query('search') search?: string,
    @Query('roleId') roleId?: string,
    @Query('status') status?: UserStatus,
    @Query('range') range?: UserDateRange,
  ) {
    return this.usersService.findAll({
      page,
      limit,
      search: search || undefined,
      roleId: roleId || undefined,
      status: status || undefined,
      range: range || undefined,
    });
  }

  @Get('roles')
  @RequirePermissions('VIEW_USERS')
  async getRoles() {
    return this.usersService.getRoles();
  }

  @Get('export')
  @RequirePermissions('MANAGE_USERS')
  async exportUsers(
    @Query('search') search: string,
    @Query('roleId') roleId: string,
    @Query('status') status: UserStatus,
    @Query('range') range: UserDateRange,
    @Res() res: express.Response,
  ) {
    const result = await this.usersService.exportUsers({
      search: search || undefined,
      roleId: roleId || undefined,
      status: status || undefined,
      range: range || undefined,
    });

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${result.filename}"`,
    );
    res.send(result.csv);
  }

  // =========================
  // PARAMETERIZED ROUTES
  // =========================

  @Get(':id')
  @RequirePermissions('VIEW_USERS')
  async findById(@Param('id', ParseUUIDPipe) userId: string) {
    return this.usersService.findById(userId);
  }

  @Patch(':id/role')
  @RequirePermissions('MANAGE_USERS')
  async assignRole(
    @Param('id', ParseUUIDPipe) userId: string,
    @Body() dto: AssignRoleDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.usersService.assignRole(userId, dto.roleId, {
      userId: user.userId,
      username: user.username,
    });
  }

  @Patch(':id/activate')
  @RequirePermissions('MANAGE_USERS')
  async activate(
    @Param('id', ParseUUIDPipe) userId: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.usersService.activateUser(userId, {
      userId: user.userId,
      username: user.username,
    });
  }

  @Patch(':id/deactivate')
  @RequirePermissions('MANAGE_USERS')
  async deactivate(
    @Param('id', ParseUUIDPipe) userId: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.usersService.deactivateUser(userId, {
      userId: user.userId,
      username: user.username,
    });
  }

  @Patch(':id/unlock')
  @RequirePermissions('MANAGE_USERS')
  async unlock(
    @Param('id', ParseUUIDPipe) userId: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.usersService.unlockUser(userId, {
      userId: user.userId,
      username: user.username,
    });
  }

  @Get(':id/permissions')
  @RequirePermissions('VIEW_USERS')
  async getUserPermissions(@Param('id', ParseUUIDPipe) userId: string) {
    return this.usersService.getUserPermissions(userId);
  }

  @Post(':id/reset-password')
  @RequirePermissions('MANAGE_USERS')
  async resetPassword(
    @Param('id', ParseUUIDPipe) userId: string,
    @Body() dto: ResetPasswordDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.usersService.resetPassword(userId, dto.temporaryPassword, {
      userId: user.userId,
      username: user.username,
    });
  }

  // =========================
  // SESSION MANAGEMENT
  // =========================

  @Get(':id/sessions')
  @RequirePermissions('MANAGE_USERS')
  async getUserSessions(@Param('id', ParseUUIDPipe) userId: string) {
    return this.usersService.getUserSessions(userId);
  }

  @Delete(':id/sessions/:sessionId')
  @RequirePermissions('MANAGE_USERS')
  @HttpCode(HttpStatus.OK)
  async revokeUserSession(
    @Param('id', ParseUUIDPipe) userId: string,
    @Param('sessionId', ParseUUIDPipe) sessionId: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.usersService.revokeUserSession(userId, sessionId, {
      userId: user.userId,
      username: user.username,
    });
  }

  @Post(':id/sessions/revoke-all')
  @RequirePermissions('MANAGE_USERS')
  @HttpCode(HttpStatus.OK)
  async revokeAllUserSessions(
    @Param('id', ParseUUIDPipe) userId: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.usersService.revokeAllUserSessions(userId, {
      userId: user.userId,
      username: user.username,
    });
  }
}
