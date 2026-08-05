import {
  Controller,
  Get,
  Post,
  Put,
  Patch,
  Param,
  Body,
  UseGuards,
  Req,
} from '@nestjs/common';

import type { Request } from 'express';

import { OrganizationRoleTypesService } from './organization-role-types.service';

import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../auth/guards/permissions.guard';
import { RequirePermissions } from '../../auth/decorators/permissions.decorator';

@Controller('organization-role-types')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class OrganizationRoleTypesController {
  constructor(private readonly service: OrganizationRoleTypesService) {}

  // =========================
  // GET ALL ROLE TYPES
  // =========================
  @Get()
  @RequirePermissions('VIEW_ORGANIZATIONS')
  findAll() {
    return this.service.findAll();
  }

  // =========================
  // GET ONE ROLE TYPE
  // =========================
  @Get(':id')
  @RequirePermissions('VIEW_ORGANIZATIONS')
  findOne(@Param('id') id: string) {
    return this.service.findOne(id);
  }

  // =========================
  // CREATE ROLE TYPE + AUDIT
  // =========================
  @Post()
  @RequirePermissions('CREATE_ORGANIZATION')
  create(@Body() dto: any, @Req() req: Request) {
    const user = req.user as any;
    return this.service.create(dto, {
      userId: user?.sub,
      username: user?.username,
    });
  }

  // =========================
  // UPDATE ROLE TYPE + AUDIT
  // =========================
  @Put(':id')
  @RequirePermissions('EDIT_ORGANIZATION')
  update(@Param('id') id: string, @Body() dto: any, @Req() req: Request) {
    const user = req.user as any;
    return this.service.update(id, dto, {
      userId: user?.sub,
      username: user?.username,
    });
  }

  // =========================
  // TOGGLE STATUS + AUDIT
  // =========================
  @Patch(':id/status')
  @RequirePermissions('EDIT_ORGANIZATION')
  toggleStatus(@Param('id') id: string, @Req() req: Request) {
    const user = req.user as any;
    return this.service.toggleStatus(id, {
      userId: user?.sub,
      username: user?.username,
    });
  }

  // =========================
  // ACTIVATE ROLE TYPE + AUDIT
  // =========================
  @Patch(':id/activate')
  @RequirePermissions('EDIT_ORGANIZATION')
  activate(@Param('id') id: string, @Req() req: Request) {
    const user = req.user as any;
    return this.service.activate(id, {
      userId: user?.sub,
      username: user?.username,
    });
  }

  // =========================
  // DEACTIVATE ROLE TYPE + AUDIT
  // =========================
  @Patch(':id/deactivate')
  @RequirePermissions('EDIT_ORGANIZATION')
  deactivate(@Param('id') id: string, @Req() req: Request) {
    const user = req.user as any;
    return this.service.deactivate(id, {
      userId: user?.sub,
      username: user?.username,
    });
  }
}
