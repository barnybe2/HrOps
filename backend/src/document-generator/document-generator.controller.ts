// document-generator.controller.ts
import {
  Controller,
  Get,
  Post,
  Param,
  UseGuards,
  Req,
  Res,
  HttpStatus,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  InternalServerErrorException,
  UseInterceptors,
  UploadedFile,
  Body,
} from '@nestjs/common';
import type { Request, Response } from 'express';

import { DocumentGeneratorService } from './document-generator.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { RequirePermissions } from '../auth/decorators/permissions.decorator';
import { FileInterceptor } from '@nestjs/platform-express/multer';

@Controller('document-generator')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class DocumentGeneratorController {
  constructor(private readonly service: DocumentGeneratorService) {}

  // =========================
  // HELPER: Safely send error response
  // When using @Res(), NestJS exception filters are bypassed
  // =========================
  private sendErrorResponse(res: Response, error: any): void {
    console.error(
      '[DocumentGeneratorController] Error:',
      error?.message || error,
    );

    let statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = 'An unexpected error occurred';

    if (error instanceof NotFoundException) {
      statusCode = HttpStatus.NOT_FOUND;
      message = error.message;
    } else if (error instanceof ForbiddenException) {
      statusCode = HttpStatus.FORBIDDEN;
      message = error.message;
    } else if (error instanceof BadRequestException) {
      statusCode = HttpStatus.BAD_REQUEST;
      message = error.message;
    } else if (error instanceof InternalServerErrorException) {
      statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
      message = error.message;
    } else if (error?.message) {
      message = error.message;
    }

    res.status(statusCode).json({
      statusCode,
      message,
      timestamp: new Date().toISOString(),
    });
  }

  // =========================
  // GET AVAILABLE VARIABLES FOR SERVICE TYPE
  // =========================
  @Get('variables/:serviceTypeCode')
  @RequirePermissions('MANAGE_DOCUMENT_TEMPLATES')
  getVariables(@Param('serviceTypeCode') serviceTypeCode: string) {
    return this.service.getAvailableVariables(serviceTypeCode);
  }

  // =========================
  // GENERATE DOCUMENT FOR REQUEST
  // =========================
  @Post('generate/:requestId')
  @RequirePermissions('MANAGE_SERVICE_REQUESTS')
  generateDocument(@Param('requestId') requestId: string, @Req() req: Request) {
    const user = req.user as any;
    return this.service.generateDocument(requestId, {
      userId: user?.sub || user?.id,
      username: user?.username,
      employeeId: user?.employeeId,
    });
  }

  // =========================
  // DOWNLOAD GENERATED DOCUMENT
  // =========================
  @Get('download/:requestId')
  @RequirePermissions('REQUEST_SERVICES')
  async downloadDocument(
    @Param('requestId') requestId: string,
    @Req() req: Request,
    @Res() res: Response,
  ): Promise<void> {
    try {
      const user = req.user as any;

      console.log('[DocumentGeneratorController] Download request:', {
        requestId,
        employeeId: user?.employeeId,
        permissions: user?.permissions,
        roleCode: user?.role?.code,
      });

      const isHrAdmin =
        user?.permissions?.includes('MANAGE_SERVICE_REQUESTS') ||
        user?.role?.code === 'HR_ADMIN' ||
        user?.roleCode === 'HR_ADMIN' ||
        false;

      const result = await this.service.getGeneratedDocument(
        requestId,
        user?.employeeId,
        isHrAdmin,
      );

      // Set response headers
      res.set({
        'Content-Type': result.mimeType || 'application/pdf',
        'Content-Disposition': `attachment; filename="${encodeURIComponent(result.fileName)}"`,
        'Content-Length': result.buffer.length.toString(),
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'no-store, no-cache, must-revalidate, private',
        Pragma: 'no-cache',
      });

      res.end(result.buffer);
    } catch (error: any) {
      this.sendErrorResponse(res, error);
    }
  }
  @Post('analyze-template')
  @RequirePermissions('MANAGE_DOCUMENT_TEMPLATES')
  @UseInterceptors(FileInterceptor('file'))
  async analyzeTemplate(
    @UploadedFile() file: Express.Multer.File,
    @Body('service_type_code') serviceTypeCode?: string,
  ) {
    if (!file) {
      throw new BadRequestException('Template file is required');
    }

    return this.service.analyzeTemplate(file.buffer, serviceTypeCode);
  }

  // =========================
  // PREVIEW GENERATED DOCUMENT
  // =========================
  @Get('preview/:requestId')
  @RequirePermissions('REQUEST_SERVICES')
  async previewDocument(
    @Param('requestId') requestId: string,
    @Req() req: Request,
    @Res() res: Response,
  ): Promise<void> {
    try {
      const user = req.user as any;

      console.log('[DocumentGeneratorController] Preview request:', {
        requestId,
        employeeId: user?.employeeId,
        permissions: user?.permissions,
        roleCode: user?.role?.code,
      });

      const isHrAdmin =
        user?.permissions?.includes('MANAGE_SERVICE_REQUESTS') ||
        user?.role?.code === 'HR_ADMIN' ||
        user?.roleCode === 'HR_ADMIN' ||
        false;

      const result = await this.service.getGeneratedDocument(
        requestId,
        user?.employeeId,
        isHrAdmin,
      );

      // Set response headers for inline viewing
      res.set({
        'Content-Type': result.mimeType || 'application/pdf',
        'Content-Disposition': `inline; filename="${encodeURIComponent(result.fileName)}"`,
        'Content-Length': result.buffer.length.toString(),
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'private, max-age=300',
      });

      res.end(result.buffer);
    } catch (error: any) {
      this.sendErrorResponse(res, error);
    }
  }
}
