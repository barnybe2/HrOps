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

import { ServiceTypesService } from './service-types.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { RequirePermissions } from '../auth/decorators/permissions.decorator';
import { CreateServiceTypeDto } from './dto/create-service-type.dto';
import { UpdateServiceTypeDto } from './dto/update-service-type.dto';

@Controller('service-types')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class ServiceTypesController {
  constructor(private readonly service: ServiceTypesService) {}

  // =========================
  // GET ALL SERVICE TYPES (HR Admin)
  // =========================
  @Get()
  @RequirePermissions('MANAGE_SERVICE_TYPES')
  findAll(@Query('includeInactive') includeInactive?: string) {
    return this.service.findAll(includeInactive === 'true');
  }

  // =========================
  // GET AVAILABLE SERVICES FOR EMPLOYEES
  // =========================
  @Get('available')
  @RequirePermissions('REQUEST_SERVICES')
  findAvailable() {
    return this.service.findAvailableForEmployees();
  }

  // =========================
  // GET STATISTICS
  // =========================
  @Get('statistics')
  @RequirePermissions('MANAGE_SERVICE_TYPES')
  getStatistics() {
    return this.service.getStatistics();
  }

  // =========================
  // GET ONE SERVICE TYPE
  // =========================
  @Get(':id')
  @RequirePermissions('MANAGE_SERVICE_TYPES')
  findOne(@Param('id') id: string) {
    return this.service.findOne(id);
  }

  // =========================
  // CREATE SERVICE TYPE
  // =========================
  @Post()
  @RequirePermissions('MANAGE_SERVICE_TYPES')
  create(@Body() dto: CreateServiceTypeDto, @Req() req: Request) {
    const user = req.user as any;
    return this.service.create(dto, {
      userId: user?.sub || user?.id,
      username: user?.username,
      employeeId: user?.employeeId,
    });
  }

  // =========================
  // UPDATE SERVICE TYPE
  // =========================
  @Patch(':id')
  @RequirePermissions('MANAGE_SERVICE_TYPES')
  update(
    @Param('id') id: string,
    @Body() dto: UpdateServiceTypeDto,
    @Req() req: Request,
  ) {
    const user = req.user as any;
    return this.service.update(id, dto, {
      userId: user?.sub || user?.id,
      username: user?.username,
    });
  }

  // =========================
  // DELETE SERVICE TYPE
  // =========================
  @Delete(':id')
  @RequirePermissions('MANAGE_SERVICE_TYPES')
  delete(@Param('id') id: string, @Req() req: Request) {
    const user = req.user as any;
    return this.service.delete(id, {
      userId: user?.sub || user?.id,
      username: user?.username,
    });
  }
}
