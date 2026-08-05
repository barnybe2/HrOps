import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  UseGuards,
  Req,
} from '@nestjs/common';

import type { Request } from 'express';

import { EmployeeManagementService } from './employee-management.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { RequirePermissions } from '../auth/decorators/permissions.decorator';

import { CreateEmployeeStatusDto } from './dto/create-employee-status.dto';
import { UpdateEmployeeStatusDto } from './dto/update-employee-status.dto';
import { AssignEmployeeStatusDto } from './dto/assign-employee-status.dto';

@Controller('employee-management')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class EmployeeManagementController {
  constructor(private readonly service: EmployeeManagementService) {}

  // =========================
  // STATIC ROUTES FIRST
  // =========================

  // STATISTICS
  @Get('statistics')
  @RequirePermissions('VIEW_EMPLOYEE')
  getStatistics() {
    return this.service.getStatistics();
  }

  // --- STATUSES ---

  @Get('statuses')
  @RequirePermissions('VIEW_EMPLOYEE')
  findAllStatuses() {
    return this.service.findAllStatuses();
  }

  @Post('statuses')
  @RequirePermissions('EDIT_EMPLOYEE')
  createStatus(@Body() dto: CreateEmployeeStatusDto, @Req() req: Request) {
    const user = req.user as any;
    return this.service.createStatus(dto, {
      userId: user?.sub,
      username: user?.username,
    });
  }

  @Patch('statuses/:id')
  @RequirePermissions('EDIT_EMPLOYEE')
  updateStatus(
    @Param('id') id: string,
    @Body() dto: UpdateEmployeeStatusDto,
    @Req() req: Request,
  ) {
    const user = req.user as any;
    return this.service.updateStatus(id, dto, {
      userId: user?.sub,
      username: user?.username,
    });
  }

  @Delete('statuses/:id')
  @RequirePermissions('EDIT_EMPLOYEE')
  deleteStatus(@Param('id') id: string, @Req() req: Request) {
    const user = req.user as any;
    return this.service.deleteStatus(id, {
      userId: user?.sub,
      username: user?.username,
    });
  }

  // --- EMPLOYEES ---

  @Get('employees')
  @RequirePermissions('VIEW_EMPLOYEE')
  findAllEmployeesWithStatus() {
    return this.service.findAllEmployeesWithStatus();
  }

  @Get('employees-dropdown')
  @RequirePermissions('VIEW_EMPLOYEE')
  getEmployeesForDropdown() {
    return this.service.getEmployeesForDropdown();
  }

  // --- ASSIGN STATUS ---

  @Post('assign-status')
  @RequirePermissions('EDIT_EMPLOYEE')
  assignStatus(@Body() dto: AssignEmployeeStatusDto, @Req() req: Request) {
    const user = req.user as any;
    return this.service.assignStatus(dto, {
      userId: user?.sub,
      username: user?.username,
    });
  }

  // --- HISTORY ---

  @Get('history')
  @RequirePermissions('VIEW_EMPLOYEE')
  findAllHistory() {
    return this.service.findAllHistory();
  }

  @Get('history/:employeeId')
  @RequirePermissions('VIEW_EMPLOYEE')
  findHistoryByEmployee(@Param('employeeId') employeeId: string) {
    return this.service.findHistoryByEmployee(employeeId);
  }
}
