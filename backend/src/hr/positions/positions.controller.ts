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

import { PositionsService } from './positions.service';

import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../auth/guards/permissions.guard';
import { RequirePermissions } from '../../auth/decorators/permissions.decorator';
import { CreatePositionDto } from './dto/create-postions.dto';
import { UpdatePositionDto } from './dto/update-postions.dto';

@Controller('positions')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class PositionsController {
  constructor(private readonly service: PositionsService) {}

  // =========================
  // GET ALL POSITIONS
  // =========================
  @Get()
  @RequirePermissions('VIEW_ORGANIZATIONS')
  findAll() {
    return this.service.findAll();
  }

  // =========================
  // GET ONE POSITION
  // =========================
  @Get(':id')
  @RequirePermissions('VIEW_ORGANIZATIONS')
  findOne(@Param('id') id: string) {
    return this.service.findOne(id);
  }

  // =========================
  // CREATE POSITION + AUDIT
  // =========================
  @Post()
  @RequirePermissions('VIEW_ORGANIZATIONS')
  create(@Body() dto: CreatePositionDto, @Req() req: Request) {
    const user = req.user as any;
    return this.service.create(dto, {
      userId: user?.sub,
      username: user?.username,
    });
  }

  // =========================
  // UPDATE POSITION + AUDIT
  // =========================
  @Put(':id')
  @RequirePermissions('VIEW_ORGANIZATIONS')
  update(
    @Param('id') id: string,
    @Body() dto: UpdatePositionDto,
    @Req() req: Request,
  ) {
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
  @RequirePermissions('VIEW_ORGANIZATIONS')
  toggleStatus(@Param('id') id: string, @Req() req: Request) {
    const user = req.user as any;
    return this.service.toggleStatus(id, {
      userId: user?.sub,
      username: user?.username,
    });
  }

  // =========================
  // ACTIVATE POSITION + AUDIT
  // =========================
  @Patch(':id/activate')
  @RequirePermissions('VIEW_ORGANIZATIONS')
  activate(@Param('id') id: string, @Req() req: Request) {
    const user = req.user as any;
    return this.service.activate(id, {
      userId: user?.sub,
      username: user?.username,
    });
  }

  // =========================
  // DEACTIVATE POSITION + AUDIT
  // =========================
  @Patch(':id/deactivate')
  @RequirePermissions('VIEW_ORGANIZATIONS')
  deactivate(@Param('id') id: string, @Req() req: Request) {
    const user = req.user as any;
    return this.service.deactivate(id, {
      userId: user?.sub,
      username: user?.username,
    });
  }
}
