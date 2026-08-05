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

import { EmployeeDocumentsService } from './employee-documents.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { RequirePermissions } from '../auth/decorators/permissions.decorator';
import { FILE_UPLOAD_CONFIG } from './file-upload.config';

import { UploadDocumentDto } from './dto/upload-document.dto';
import { ReviewDocumentDto } from './dto/review-document.dto';
import { Public } from '../auth/decorators/public.decorator';

@Controller('employee-documents')
export class EmployeeDocumentsController {
  constructor(private readonly service: EmployeeDocumentsService) {}

  // =========================
  // STATIC ROUTES FIRST
  // =========================

  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Get()
  @RequirePermissions('VIEW_DOCUMENTS')
  findAll(
    @Query('status') status?: string,
    @Query('employeeId') employeeId?: string,
    @Query('documentTypeId') documentTypeId?: string,
  ) {
    return this.service.findAll({ status, employeeId, documentTypeId });
  }

  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Get('pending')
  @RequirePermissions('REVIEW_DOCUMENTS')
  getPendingReview() {
    return this.service.getPendingReview();
  }

  @Get('statistics')
  @RequirePermissions('VIEW_DOCUMENTS')
  getStatistics() {
    return this.service.getStatistics();
  }

  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Get('employees')
  @RequirePermissions('UPLOAD_DOCUMENTS')
  getEmployeesForUpload() {
    return this.service.getEmployeesForUpload();
  }

  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Get('my-documents')
  @RequirePermissions('VIEW_OWN_DOCUMENTS')
  findMyDocuments(@Req() req: Request) {
    const user = req.user as any;
    return this.service.findByEmployee(user.employeeId, user.employeeId, false);
  }

  // Approved documents — HR Admin search & filter
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Get('approved')
  @RequirePermissions('VIEW_DOCUMENTS')
  findApproved(
    @Query('search') search?: string,
    @Query('document_type_id') documentTypeId?: string,
  ) {
    return this.service.findApproved({
      search,
      document_type_id: documentTypeId,
    });
  }

  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Get('employee/:employeeId')
  @RequirePermissions('VIEW_DOCUMENTS')
  findByEmployee(@Param('employeeId') employeeId: string, @Req() req: Request) {
    const user = req.user as any;
    return this.service.findByEmployee(employeeId, user.employeeId, true);
  }

  @Public()
  @Get('preview/:token')
  async previewFile(
    @Param('token') token: string,
    @Res({ passthrough: true }) res: Response,
  ): Promise<StreamableFile> {
    const result = await this.service.downloadFile(token);

    res.set({
      'Content-Type': result.mimeType,
      'Content-Disposition': `inline; filename="${encodeURIComponent(result.fileName)}"`,
      'Content-Length': result.buffer.length,
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'private, max-age=300',
    });

    return new StreamableFile(result.buffer);
  }

  @Public()
  @Get('download/:token')
  async downloadFile(
    @Param('token') token: string,
    @Res({ passthrough: true }) res: Response,
  ): Promise<StreamableFile> {
    const result = await this.service.downloadFile(token);

    res.set({
      'Content-Type': result.mimeType,
      'Content-Disposition': `attachment; filename="${encodeURIComponent(result.fileName)}"`,
      'Content-Length': result.buffer.length,
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'no-store, no-cache, must-revalidate, private',
      Pragma: 'no-cache',
    });

    return new StreamableFile(result.buffer);
  }

  // =========================
  // PARAM ROUTES — with ownership checks
  // =========================

  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Get(':id/preview-token')
  @RequirePermissions('VIEW_OWN_DOCUMENTS')
  getPreviewToken(@Param('id') id: string, @Req() req: Request) {
    const user = req.user as any;
    const isHrAdmin =
      user.permissions?.includes('REVIEW_DOCUMENTS') ||
      user.permissions?.includes('VIEW_DOCUMENTS') ||
      false;
    return this.service.getPreviewToken(id, user.employeeId, isHrAdmin);
  }

  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Get(':id/download-token')
  @RequirePermissions('VIEW_OWN_DOCUMENTS')
  getDownloadToken(@Param('id') id: string, @Req() req: Request) {
    const user = req.user as any;
    const isHrAdmin = user.permissions?.includes('VIEW_DOCUMENTS') || false;
    return this.service.getDownloadToken(id, user.employeeId, isHrAdmin);
  }

  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Get(':id')
  @RequirePermissions('VIEW_OWN_DOCUMENTS')
  findOne(@Param('id') id: string, @Req() req: Request) {
    const user = req.user as any;
    const isHrAdmin = user.permissions?.includes('VIEW_DOCUMENTS') || false;
    return this.service.findOne(id, user.employeeId, isHrAdmin);
  }

  // =========================
  // POST ROUTES
  // =========================

  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Post('upload')
  @RequirePermissions('UPLOAD_DOCUMENTS')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: FILE_UPLOAD_CONFIG.MAX_FILE_SIZE },
    }),
  )
  uploadOnBehalf(
    @Body() dto: UploadDocumentDto,
    @UploadedFile() file: Express.Multer.File,
    @Req() req: Request,
  ) {
    const user = req.user as any;
    const ipAddress =
      req.ip || req.headers['x-forwarded-for'] || req.socket.remoteAddress;

    return this.service.upload(dto, file, 'HR_ADMIN', {
      userId: user?.sub,
      username: user?.username,
      employeeId: user?.employeeId,
      ipAddress: ipAddress as string,
    });
  }

  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Post('upload-my-document')
  @RequirePermissions('UPLOAD_OWN_DOCUMENTS')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: FILE_UPLOAD_CONFIG.MAX_FILE_SIZE },
    }),
  )
  uploadMyDocument(
    @Body() dto: Omit<UploadDocumentDto, 'employee_id'>,
    @UploadedFile() file: Express.Multer.File,
    @Req() req: Request,
  ) {
    const user = req.user as any;
    const ipAddress =
      req.ip || req.headers['x-forwarded-for'] || req.socket.remoteAddress;

    const fullDto = {
      ...dto,
      employee_id: user.employeeId,
    };

    return this.service.upload(fullDto, file, 'EMPLOYEE', {
      userId: user?.sub,
      username: user?.username,
      employeeId: user?.employeeId,
      ipAddress: ipAddress as string,
    });
  }

  // =========================
  // PATCH ROUTES
  // =========================

  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Patch(':id/review')
  @RequirePermissions('REVIEW_DOCUMENTS')
  review(
    @Param('id') id: string,
    @Body() dto: ReviewDocumentDto,
    @Req() req: Request,
  ) {
    const user = req.user as any;
    return this.service.review(id, dto, {
      userId: user?.sub,
      username: user?.username,
    });
  }

  // =========================
  // DELETE ROUTES
  // =========================

  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Delete(':id')
  @RequirePermissions('DELETE_DOCUMENTS')
  delete(@Param('id') id: string, @Req() req: Request) {
    const user = req.user as any;
    return this.service.delete(id, {
      userId: user?.sub,
      username: user?.username,
    });
  }
}
