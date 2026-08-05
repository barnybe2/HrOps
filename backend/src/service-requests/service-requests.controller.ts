import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Body,
  Query,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  Res,
  Req,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Response, Request } from 'express';

import { ServiceRequestsService } from './service-requests.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { RequirePermissions } from '../auth/decorators/permissions.decorator';
import { CreateServiceRequestDto } from './dto/create-service-request.dto';
import { ReviewServiceRequestDto } from './dto/review-service-request.dto';
import { RevokeServiceRequestDto } from './dto/revoke-service-request.dto';
import { RevocationReviewDto } from './dto/revocation-review.dto';

@Controller('service-requests')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class ServiceRequestsController {
  constructor(private readonly service: ServiceRequestsService) {}

  // ============================================================
  // STATIC + SPECIFIC ROUTES FIRST (must come before generic :id)
  // ============================================================

  // GET /service-requests (ALL — HR Admin)
  @Get()
  @RequirePermissions('MANAGE_SERVICE_REQUESTS')
  findAll(
    @Query('status') status?: string,
    @Query('serviceTypeId') serviceTypeId?: string,
    @Query('employeeId') employeeId?: string,
  ) {
    return this.service.findAll({ status, serviceTypeId, employeeId });
  }

  // GET /service-requests/my-requests
  @Get('my-requests')
  @RequirePermissions('REQUEST_SERVICES')
  findMyRequests(@Req() req: Request) {
    const user = req.user as any;
    return this.service.findMyRequests(user.employeeId);
  }

  // GET /service-requests/my-documents
  @Get('my-documents')
  @RequirePermissions('REQUEST_SERVICES')
  findMyDocuments(@Req() req: Request) {
    const user = req.user as any;
    return this.service.findCompletedForEmployee(user.employeeId);
  }

  // GET /service-requests/pending
  @Get('pending')
  @RequirePermissions('MANAGE_SERVICE_REQUESTS')
  findPending() {
    return this.service.findPending();
  }

  // GET /service-requests/statistics
  @Get('statistics')
  @RequirePermissions('MANAGE_SERVICE_REQUESTS')
  getStatistics() {
    return this.service.getStatistics();
  }

  // GET /service-requests/archive
  @Get('archive')
  @RequirePermissions('MANAGE_SERVICE_REQUESTS')
  getArchive(
    @Query('status') status?: string,
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    return this.service.getArchive({
      status,
      search,
      page: page ? parseInt(page, 10) : undefined,
      pageSize: pageSize ? parseInt(pageSize, 10) : undefined,
    });
  }

  // GET /service-requests/can-request/:serviceTypeId
  @Get('can-request/:serviceTypeId')
  @RequirePermissions('REQUEST_SERVICES')
  canRequest(
    @Param('serviceTypeId') serviceTypeId: string,
    @Req() req: Request,
  ) {
    const user = req.user as any;
    return this.service.canRequestService(user.employeeId, serviceTypeId);
  }

  // GET /service-requests/:id/download  ← MUST be before :id
  @Get(':id/download')
  @RequirePermissions('MANAGE_SERVICE_REQUESTS')
  async downloadDocument(@Param('id') id: string, @Res() res: Response) {
    const { buffer, fileName, mimeType } =
      await this.service.readGeneratedDocument(id);
    res.setHeader('Content-Type', mimeType);
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${encodeURIComponent(fileName)}"`,
    );
    res.send(buffer);
  }

  // GET /service-requests/:id/revocation-letter  ← MUST be before :id
  @Get(':id/revocation-letter')
  @RequirePermissions('MANAGE_SERVICE_REQUESTS')
  async downloadRevocationLetter(
    @Param('id') id: string,
    @Res() res: Response,
  ) {
    const { buffer, fileName, mimeType } =
      await this.service.readRevocationLetter(id);
    res.setHeader('Content-Type', mimeType);
    res.setHeader(
      'Content-Disposition',
      `inline; filename="${encodeURIComponent(fileName)}"`,
    );
    res.send(buffer);
  }

  // GET /service-requests/:id  ← generic :id MUST be LAST
  @Get(':id')
  @RequirePermissions('REQUEST_SERVICES')
  findOne(@Param('id') id: string, @Req() req: Request) {
    const user = req.user as any;
    const isHrAdmin =
      user.permissions?.includes('MANAGE_SERVICE_REQUESTS') || false;
    return this.service.findOne(id, user.employeeId, isHrAdmin);
  }

  // ============================================================
  // MUTATIONS (no ordering concern)
  // ============================================================

  // POST /service-requests
  @Post()
  @RequirePermissions('REQUEST_SERVICES')
  create(@Body() dto: CreateServiceRequestDto, @Req() req: Request) {
    const user = req.user as any;
    return this.service.create(dto, {
      userId: user?.sub || user?.id,
      username: user?.username,
      employeeId: user?.employeeId,
    });
  }

  // POST /service-requests/revoke  (multipart — uploads revocation letter)
  @Post('revoke')
  @RequirePermissions('REQUEST_SERVICES')
  @UseInterceptors(FileInterceptor('file'))
  requestRevocation(
    @Body() dto: RevokeServiceRequestDto,
    @UploadedFile() file: Express.Multer.File | undefined,
    @Req() req: Request,
  ) {
    const user = req.user as any;
    return this.service.requestRevocation(dto, file, {
      userId: user?.sub || user?.id,
      username: user?.username,
      employeeId: user?.employeeId,
    });
  }

  // PATCH /service-requests/:id/review
  @Patch(':id/review')
  @RequirePermissions('MANAGE_SERVICE_REQUESTS')
  review(
    @Param('id') id: string,
    @Body() dto: ReviewServiceRequestDto,
    @Req() req: Request,
  ) {
    const user = req.user as any;
    return this.service.review(id, dto, {
      userId: user?.sub || user?.id,
      username: user?.username,
      employeeId: user?.employeeId,
    });
  }

  // PATCH /service-requests/:id/review-revocation
  @Patch(':id/review-revocation')
  @RequirePermissions('MANAGE_SERVICE_REQUESTS')
  reviewRevocation(
    @Param('id') id: string,
    @Body() dto: RevocationReviewDto,
    @Req() req: Request,
  ) {
    const user = req.user as any;
    return this.service.reviewRevocation(id, dto, {
      userId: user?.sub || user?.id,
      username: user?.username,
      employeeId: user?.employeeId,
    });
  }
}
