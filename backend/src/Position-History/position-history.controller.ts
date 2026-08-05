// position-history.controller.ts

import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  Query,
  UseGuards,
  Req,
} from '@nestjs/common';

import type { Request } from 'express';

import { PositionHistoryService } from './position-history.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { RequirePermissions } from '../auth/decorators/permissions.decorator';

import { CreatePositionHistoryDto } from './dto/create-position-history.dto';
import { UpdatePositionHistoryDto } from './dto/update-position-history.dto';
import { ChangeEmployeePositionDto } from './dto/change-employee-position.dto';

@Controller('position-history')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class PositionHistoryController {
  constructor(private readonly service: PositionHistoryService) {}

  // =========================
  // STATIC ROUTES FIRST
  // =========================

  @Get('statistics')
  @RequirePermissions('VIEW_EMPLOYEE')
  getStatistics() {
    return this.service.getStatistics();
  }

  @Get('current')
  @RequirePermissions('VIEW_EMPLOYEE')
  findCurrentPositions() {
    return this.service.findCurrentPositions();
  }

  // REFINED: Accepts ?search query parameter, excludes Super Admin
  @Get('employees-dropdown')
  @RequirePermissions('VIEW_EMPLOYEE')
  getEmployeesForDropdown(@Query('search') search?: string) {
    return this.service.getEmployeesForDropdown(search);
  }

  // REFINED: Accepts ?search query parameter, returns occupancy status
  @Get('positions-dropdown')
  @RequirePermissions('VIEW_EMPLOYEE')
  getPositionsForDropdown(@Query('search') search?: string) {
    return this.service.getPositionsForDropdown(search);
  }

  // REFINED: Accepts ?parent_id for hierarchical selection
  @Get('organization-nodes-dropdown')
  @RequirePermissions('VIEW_EMPLOYEE')
  getOrganizationNodesForDropdown(@Query('parent_id') parentId?: string) {
    return this.service.getOrganizationNodesForDropdown(parentId);
  }

  @Get()
  @RequirePermissions('VIEW_EMPLOYEE')
  findAll() {
    return this.service.findAll();
  }

  @Post()
  @RequirePermissions('EDIT_EMPLOYEE')
  create(@Body() dto: CreatePositionHistoryDto, @Req() req: Request) {
    const user = req.user as any;
    return this.service.create(dto, {
      userId: user?.sub,
      username: user?.username,
    });
  }

  @Post('change-position')
  @RequirePermissions('EDIT_EMPLOYEE')
  changePosition(@Body() dto: ChangeEmployeePositionDto, @Req() req: Request) {
    const user = req.user as any;
    return this.service.changePosition(dto, {
      userId: user?.sub,
      username: user?.username,
    });
  }

  // =========================
  // PARAM ROUTES AFTER
  // =========================

  @Get('employee/:employeeId')
  @RequirePermissions('VIEW_EMPLOYEE')
  findByEmployee(@Param('employeeId') employeeId: string) {
    return this.service.findByEmployee(employeeId);
  }

  @Get(':id')
  @RequirePermissions('VIEW_EMPLOYEE')
  findOne(@Param('id') id: string) {
    return this.service.findOne(id);
  }

  @Patch(':id')
  @RequirePermissions('EDIT_EMPLOYEE')
  update(
    @Param('id') id: string,
    @Body() dto: UpdatePositionHistoryDto,
    @Req() req: Request,
  ) {
    const user = req.user as any;
    return this.service.update(id, dto, {
      userId: user?.sub,
      username: user?.username,
    });
  }

  @Delete(':id')
  @RequirePermissions('EDIT_EMPLOYEE')
  remove(@Param('id') id: string, @Req() req: Request) {
    const user = req.user as any;
    return this.service.remove(id, {
      userId: user?.sub,
      username: user?.username,
    });
  }
}
