import {
  Controller,
  Get,
  Post,
  Put,
  Patch,
  Param,
  Body,
  Query,
  UseGuards,
  Req,
} from '@nestjs/common';

import type { Request } from 'express';

import { DocumentTypesService } from './document-types.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { RequirePermissions } from '../auth/decorators/permissions.decorator';

import { CreateDocumentTypeDto } from './dto/create-document-type.dto';
import { UpdateDocumentTypeDto } from './dto/update-document-type.dto';

@Controller('document-types')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class DocumentTypesController {
  constructor(private readonly service: DocumentTypesService) {}

  // =========================
  // STATIC ROUTES FIRST
  // =========================

  @Get()
  @RequirePermissions('VIEW_DOCUMENTS')
  findAll(@Query('includeInactive') includeInactive?: string) {
    return this.service.findAll(includeInactive === 'true');
  }

  // Employee-accessible route — uses different permission
  @Get('employee-active')
  @RequirePermissions('VIEW_OWN_DOCUMENTS')
  findActiveForEmployee() {
    return this.service.findAll(false);
  }

  // =========================
  // PARAM ROUTES AFTER
  // =========================

  @Get(':id')
  @RequirePermissions('VIEW_DOCUMENTS')
  findOne(@Param('id') id: string) {
    return this.service.findOne(id);
  }

  @Post()
  @RequirePermissions('MANAGE_DOCUMENT_TYPES')
  create(@Body() dto: CreateDocumentTypeDto, @Req() req: Request) {
    const user = req.user as any;
    return this.service.create(dto, {
      userId: user?.sub,
      username: user?.username,
    });
  }

  @Put(':id')
  @RequirePermissions('MANAGE_DOCUMENT_TYPES')
  update(
    @Param('id') id: string,
    @Body() dto: UpdateDocumentTypeDto,
    @Req() req: Request,
  ) {
    const user = req.user as any;
    return this.service.update(id, dto, {
      userId: user?.sub,
      username: user?.username,
    });
  }

  @Patch(':id/activate')
  @RequirePermissions('MANAGE_DOCUMENT_TYPES')
  activate(@Param('id') id: string, @Req() req: Request) {
    const user = req.user as any;
    return this.service.activate(id, {
      userId: user?.sub,
      username: user?.username,
    });
  }

  @Patch(':id/deactivate')
  @RequirePermissions('MANAGE_DOCUMENT_TYPES')
  deactivate(@Param('id') id: string, @Req() req: Request) {
    const user = req.user as any;
    return this.service.deactivate(id, {
      userId: user?.sub,
      username: user?.username,
    });
  }

  @Patch(':id/status')
  @RequirePermissions('MANAGE_DOCUMENT_TYPES')
  toggleStatus(@Param('id') id: string, @Req() req: Request) {
    const user = req.user as any;
    return this.service.toggleStatus(id, {
      userId: user?.sub,
      username: user?.username,
    });
  }
}
