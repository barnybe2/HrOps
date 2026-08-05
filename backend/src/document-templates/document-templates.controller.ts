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
  UseInterceptors,
  UploadedFile,
  Req,
  Res,
  StreamableFile,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Request, Response } from 'express';

import { DocumentTemplatesService } from './document-templates.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { RequirePermissions } from '../auth/decorators/permissions.decorator';
import { CreateDocumentTemplateDto } from './dto/create-document-template.dto';
import { UpdateDocumentTemplateDto } from './dto/update-document-template.dto';

@Controller('document-templates')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class DocumentTemplatesController {
  constructor(private readonly service: DocumentTemplatesService) {}

  @Get()
  @RequirePermissions('MANAGE_SERVICE_TYPES')
  findAll(
    @Query('serviceTypeId') serviceTypeId?: string,
    @Query('includeInactive') includeInactive?: string,
  ) {
    return this.service.findAll({
      serviceTypeId,
      includeInactive: includeInactive === 'true',
    });
  }

  @Get('by-service-type/:serviceTypeId')
  @RequirePermissions('MANAGE_SERVICE_REQUESTS')
  findByServiceType(@Param('serviceTypeId') serviceTypeId: string) {
    return this.service.findByServiceType(serviceTypeId);
  }

  @Get('user-input-fields/by-service-type/:serviceTypeId')
  @RequirePermissions('REQUEST_SERVICES')
  getUserInputFieldsByServiceType(
    @Param('serviceTypeId') serviceTypeId: string,
  ) {
    return this.service.getUserInputFieldsByServiceType(serviceTypeId);
  }

  @Get(':id/user-input-fields')
  @RequirePermissions('REQUEST_SERVICES')
  getUserInputFields(@Param('id') id: string) {
    return this.service.getUserInputFields(id);
  }

  // Version history
  @Get(':id/versions')
  @RequirePermissions('MANAGE_SERVICE_TYPES')
  getVersionHistory(@Param('id') id: string) {
    return this.service.getVersionHistory(id);
  }

  // Download specific version
  @Get('versions/:versionId/download')
  @RequirePermissions('MANAGE_SERVICE_TYPES')
  async downloadVersion(
    @Param('versionId') versionId: string,
    @Res({ passthrough: true }) res: Response,
  ): Promise<StreamableFile> {
    const result = await this.service.downloadVersion(versionId);
    res.set({
      'Content-Type': result.mimeType,
      'Content-Disposition': `attachment; filename="${encodeURIComponent(result.fileName)}"`,
      'Content-Length': result.buffer.length,
    });
    return new StreamableFile(result.buffer);
  }

  @Get(':id')
  @RequirePermissions('MANAGE_SERVICE_TYPES')
  findOne(@Param('id') id: string) {
    return this.service.findOne(id);
  }

  @Get(':id/download')
  @RequirePermissions('MANAGE_SERVICE_TYPES')
  async download(
    @Param('id') id: string,
    @Res({ passthrough: true }) res: Response,
  ): Promise<StreamableFile> {
    const result = await this.service.downloadTemplate(id);
    res.set({
      'Content-Type': result.mimeType,
      'Content-Disposition': `attachment; filename="${encodeURIComponent(result.fileName)}"`,
      'Content-Length': result.buffer.length,
    });
    return new StreamableFile(result.buffer);
  }

  @Post()
  @RequirePermissions('MANAGE_SERVICE_TYPES')
  @UseInterceptors(
    FileInterceptor('file', { limits: { fileSize: 10 * 1024 * 1024 } }),
  )
  create(
    @Body() dto: CreateDocumentTemplateDto,
    @UploadedFile() file: Express.Multer.File,
    @Req() req: Request,
  ) {
    const user = req.user as any;
    return this.service.create(dto, file, {
      userId: user?.sub || user?.id,
      username: user?.username,
      employeeId: user?.employeeId,
    });
  }

  @Patch(':id')
  @RequirePermissions('MANAGE_SERVICE_TYPES')
  update(
    @Param('id') id: string,
    @Body() dto: UpdateDocumentTemplateDto,
    @Req() req: Request,
  ) {
    const user = req.user as any;
    return this.service.update(id, dto, {
      userId: user?.sub || user?.id,
      username: user?.username,
    });
  }

  @Post(':id/upload-version')
  @RequirePermissions('MANAGE_SERVICE_TYPES')
  @UseInterceptors(
    FileInterceptor('file', { limits: { fileSize: 10 * 1024 * 1024 } }),
  )
  uploadNewVersion(
    @Param('id') id: string,
    @UploadedFile() file: Express.Multer.File,
    @Body('change_note') changeNote: string,
    @Req() req: Request,
  ) {
    const user = req.user as any;
    return this.service.uploadNewVersion(id, file, changeNote, {
      userId: user?.sub || user?.id,
      username: user?.username,
      employeeId: user?.employeeId,
    });
  }

  // Rollback to version
  @Post(':id/rollback/:versionId')
  @RequirePermissions('MANAGE_SERVICE_TYPES')
  rollbackToVersion(
    @Param('id') id: string,
    @Param('versionId') versionId: string,
    @Req() req: Request,
  ) {
    const user = req.user as any;
    return this.service.rollbackToVersion(id, versionId, {
      userId: user?.sub || user?.id,
      username: user?.username,
      employeeId: user?.employeeId,
    });
  }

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
