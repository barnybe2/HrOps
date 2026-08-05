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

import { NodeTypesService } from './node-types.service';

import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../auth/guards/permissions.guard';
import { RequirePermissions } from '../../auth/decorators/permissions.decorator';

@Controller('organization-node-types')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class NodeTypesController {
  constructor(private readonly service: NodeTypesService) {}

  @Get()
  @RequirePermissions('VIEW_ORGANIZATIONS')
  findAll() {
    return this.service.findAll();
  }

  @Post()
  @RequirePermissions('VIEW_ORGANIZATIONS')
  create(@Body() dto: any, @Req() req: Request) {
    const user = req.user as any;
    return this.service.create(dto, {
      userId: user?.sub,
      username: user?.username,
    });
  }

  @Put(':id')
  @RequirePermissions('VIEW_ORGANIZATIONS')
  update(@Param('id') id: string, @Body() dto: any, @Req() req: Request) {
    const user = req.user as any;
    return this.service.update(id, dto, {
      userId: user?.sub,
      username: user?.username,
    });
  }

  @Patch(':id/status')
  @RequirePermissions('VIEW_ORGANIZATIONS')
  toggleStatus(@Param('id') id: string, @Req() req: Request) {
    const user = req.user as any;
    return this.service.toggleStatus(id, {
      userId: user?.sub,
      username: user?.username,
    });
  }
}
