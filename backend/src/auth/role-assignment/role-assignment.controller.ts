import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Req,
  UseGuards,
} from '@nestjs/common';

import type { Request } from 'express';

import { RoleAssignmentService } from './role-assignment.service';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';
import { PermissionsGuard } from '../guards/permissions.guard';
import { RequirePermissions } from '../decorators/permissions.decorator';
import { AssignRoleDto } from '../dto/assign-role.dto';

@Controller('role-assignment')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class RoleAssignmentController {
  constructor(private readonly service: RoleAssignmentService) {}

  // STATIC ROUTES FIRST

  @Get('pending-count')
  getPendingCount() {
    return this.service.getPendingCount();
  }

  @Get('pending')
  @RequirePermissions('ASSIGN_ROLE')
  getPendingRequests() {
    return this.service.getPendingRequests();
  }

  @Get('available-roles')
  @RequirePermissions('ASSIGN_ROLE')
  getAvailableRoles() {
    return this.service.getAvailableRoles();
  }

  @Get()
  @RequirePermissions('ASSIGN_ROLE')
  getAllRequests() {
    return this.service.getAllRequests();
  }

  // PARAM ROUTES AFTER

  @Patch(':id/assign-role')
  @RequirePermissions('ASSIGN_ROLE')
  assignRole(
    @Param('id') id: string,
    @Body() dto: AssignRoleDto,
    @Req() req: Request,
  ) {
    const user = req.user as any;
    return this.service.assignRole(id, dto.roleId, user?.sub, user?.username);
  }
}
