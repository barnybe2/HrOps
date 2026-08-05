import {
  Controller,
  Get,
  Post,
  Patch,
  Put,
  Body,
  Param,
  Query,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';
import { PermissionsService } from './permissions.service';
import { CreatePermissionDto } from './dto/create-permission.dto';
import { UpdatePermissionDto } from './dto/update-permission.dto';
import { UpdateRolePermissionsDto } from './dto/update-role-permissions.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { RequirePermissions } from '../auth/decorators/permissions.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { AuthUser } from '../auth/interfaces/auth.interfaces';

@Controller('permissions')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class PermissionsController {
  constructor(private readonly permissionsService: PermissionsService) {}

  // =========================
  // STATIC ROUTES FIRST (before :id)
  // =========================

  @Get()
  @RequirePermissions('VIEW_PERMISSION')
  findAll(
    @Query('search') search?: string,
    @Query('module') module?: string,
    @Query('status') status?: string,
  ) {
    return this.permissionsService.findAll(
      search || undefined,
      module || undefined,
      status || undefined,
    );
  }

  @Get('modules')
  @RequirePermissions('VIEW_PERMISSION')
  getDistinctModules() {
    return this.permissionsService.getDistinctModules();
  }

  @Get('role-permissions/:roleId')
  @RequirePermissions('VIEW_PERMISSION')
  getRolePermissions(@Param('roleId', ParseUUIDPipe) roleId: string) {
    return this.permissionsService.getRolePermissions(roleId);
  }

  @Put('role-permissions/:roleId')
  @RequirePermissions('ASSIGN_PERMISSIONS')
  updateRolePermissions(
    @Param('roleId', ParseUUIDPipe) roleId: string,
    @Body() dto: UpdateRolePermissionsDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.permissionsService.updateRolePermissions(
      roleId,
      dto.permissionIds,
      {
        userId: user.userId,
        username: user.username,
      },
    );
  }

  @Post()
  @RequirePermissions('CREATE_PERMISSION')
  create(@Body() dto: CreatePermissionDto, @CurrentUser() user: AuthUser) {
    return this.permissionsService.create(dto, {
      userId: user.userId,
      username: user.username,
    });
  }

  // =========================
  // PARAMETERIZED ROUTES
  // =========================

  @Get(':id')
  @RequirePermissions('VIEW_PERMISSION')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.permissionsService.findOne(id);
  }

  @Patch(':id')
  @RequirePermissions('EDIT_PERMISSION')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdatePermissionDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.permissionsService.update(id, dto, {
      userId: user.userId,
      username: user.username,
    });
  }

  @Patch(':id/activate')
  @RequirePermissions('EDIT_PERMISSION')
  activate(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.permissionsService.activatePermission(id, {
      userId: user.userId,
      username: user.username,
    });
  }

  @Patch(':id/deactivate')
  @RequirePermissions('EDIT_PERMISSION')
  deactivate(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.permissionsService.deactivatePermission(id, {
      userId: user.userId,
      username: user.username,
    });
  }
}
