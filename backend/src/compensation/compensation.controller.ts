import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Body,
  UseGuards,
  Req,
} from '@nestjs/common';

import type { Request } from 'express';

import { CompensationService } from './compensation.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { RequirePermissions } from '../auth/decorators/permissions.decorator';

import { CreateCompensationDto } from './dto/create-compensation.dto';
import { UpdateCompensationDto } from './dto/update-compensation.dto';

@Controller('compensations')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class CompensationController {
  constructor(private readonly compensationService: CompensationService) {}

  // =========================
  // STATIC ROUTES FIRST
  // =========================

  @Get('statistics')
  @RequirePermissions('VIEW_COMPENSATION')
  getStatistics() {
    return this.compensationService.getStatistics();
  }

  @Get('employees-dropdown')
  @RequirePermissions('VIEW_COMPENSATION')
  getEmployeesForDropdown() {
    return this.compensationService.getEmployeesForDropdown();
  }

  @Get('active')
  @RequirePermissions('VIEW_COMPENSATION')
  findActive() {
    return this.compensationService.findActive();
  }

  @Get()
  @RequirePermissions('VIEW_COMPENSATION')
  findAll() {
    return this.compensationService.findAll();
  }

  @Post()
  @RequirePermissions('CREATE_COMPENSATION')
  create(@Body() dto: CreateCompensationDto, @Req() req: Request) {
    const user = req.user as any;
    return this.compensationService.create(dto, {
      userId: user?.sub,
      username: user?.username,
    });
  }

  // =========================
  // PARAM ROUTES AFTER
  // =========================

  @Get('employee/:employeeId')
  @RequirePermissions('VIEW_COMPENSATION')
  findByEmployee(@Param('employeeId') employeeId: string) {
    return this.compensationService.findByEmployee(employeeId);
  }

  @Get(':id')
  @RequirePermissions('VIEW_COMPENSATION')
  findOne(@Param('id') id: string) {
    return this.compensationService.findOne(id);
  }

  @Patch(':id')
  @RequirePermissions('EDIT_COMPENSATION')
  update(
    @Param('id') id: string,
    @Body() dto: UpdateCompensationDto,
    @Req() req: Request,
  ) {
    const user = req.user as any;
    return this.compensationService.update(id, dto, {
      userId: user?.sub,
      username: user?.username,
    });
  }

  @Patch(':id/deactivate')
  @RequirePermissions('EDIT_COMPENSATION')
  deactivate(@Param('id') id: string, @Req() req: Request) {
    const user = req.user as any;
    return this.compensationService.deactivate(id, {
      userId: user?.sub,
      username: user?.username,
    });
  }
}
