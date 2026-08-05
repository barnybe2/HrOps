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

import { OrganizationNodesService } from './organization-nodes.service';

import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../auth/guards/permissions.guard';
import { RequirePermissions } from '../../auth/decorators/permissions.decorator';

import { CreateNodeDto } from './dto/create-node.dto';
import { UpdateNodeDto } from './dto/update-node.dto';

@Controller('organization-nodes')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class OrganizationNodesController {
  constructor(private readonly service: OrganizationNodesService) {}

  @Get()
  @RequirePermissions('VIEW_ORGANIZATIONS')
  findAll() {
    return this.service.findAll();
  }

  @Get('tree')
  @RequirePermissions('VIEW_ORGANIZATIONS')
  getTree() {
    return this.service.getTree();
  }

  @Get(':id')
  @RequirePermissions('VIEW_ORGANIZATIONS')
  findOne(@Param('id') id: string) {
    return this.service.findOne(id);
  }

  @Post()
  @RequirePermissions('CREATE_ORGANIZATION')
  create(@Body() dto: CreateNodeDto, @Req() req: Request) {
    const user = req.user as any;
    return this.service.create(dto, {
      userId: user?.sub,
      username: user?.username,
    });
  }

  @Put(':id')
  @RequirePermissions('EDIT_ORGANIZATION')
  update(
    @Param('id') id: string,
    @Body() dto: UpdateNodeDto,
    @Req() req: Request,
  ) {
    const user = req.user as any;
    return this.service.update(id, dto, {
      userId: user?.sub,
      username: user?.username,
    });
  }

  @Patch(':id/status')
  @RequirePermissions('EDIT_ORGANIZATION')
  toggleStatus(@Param('id') id: string, @Req() req: Request) {
    const user = req.user as any;
    return this.service.toggleStatus(id, {
      userId: user?.sub,
      username: user?.username,
    });
  }
}
