import {
  Controller,
  Get,
  Query,
  Param,
  Res,
  UseGuards,
  ParseIntPipe,
  DefaultValuePipe,
  ParseUUIDPipe,
} from '@nestjs/common';
import type { Response } from 'express';
import { AuditService } from './audit.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { RequirePermissions } from '../auth/decorators/permissions.decorator';
import type { AuditDateRange } from './audit.types';

@Controller('audit-logs')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class AuditController {
  constructor(private readonly auditService: AuditService) {}

  // =========================
  // FILTER OPTIONS
  // =========================
  @Get('filter-options')
  @RequirePermissions('VIEW_AUDIT')
  getFilterOptions() {
    return this.auditService.getFilterOptions();
  }

  // =========================
  // DISTINCT ACTIONS (Legacy)
  // =========================
  @Get('distinct-actions')
  @RequirePermissions('VIEW_AUDIT')
  getDistinctActions() {
    return this.auditService.getDistinctActions();
  }

  // =========================
  // LOGIN HISTORY
  // =========================
  @Get('login-history')
  @RequirePermissions('VIEW_AUDIT')
  getLoginHistory(
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(50), ParseIntPipe) limit: number,
    @Query('search') search?: string,
    @Query('status') status?: string,
    @Query('range') range?: AuditDateRange,
  ) {
    return this.auditService.getLoginHistory({
      page,
      limit,
      search: search || undefined,
      status: status || undefined,
      range: range || undefined,
    });
  }

  // =========================
  // SINGLE LOGIN HISTORY
  // =========================
  @Get('login-history/:id')
  @RequirePermissions('VIEW_AUDIT')
  getLoginHistoryById(@Param('id', ParseUUIDPipe) id: string) {
    return this.auditService.getLoginHistoryById(id);
  }

  // =========================
  // EXPORT AUDIT LOGS
  // =========================
  @Get('export')
  @RequirePermissions('EXPORT_AUDIT')
  async exportAuditLogs(
    @Query('search') search: string,
    @Query('action') action: string,
    @Query('entityType') entityType: string,
    @Query('username') username: string,
    @Query('status') status: string,
    @Query('range') range: AuditDateRange,
    @Res() res: Response,
  ) {
    const result = await this.auditService.exportAuditLogs({
      search: search || undefined,
      action: action || undefined,
      entityType: entityType || undefined,
      username: username || undefined,
      status: status || undefined,
      range: range || undefined,
    });

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${result.filename}"`,
    );
    res.send(result.csv);
  }

  // =========================
  // EXPORT LOGIN HISTORY
  // =========================
  @Get('login-history/export')
  @RequirePermissions('EXPORT_AUDIT')
  async exportLoginHistory(
    @Query('search') search: string,
    @Query('status') status: string,
    @Query('range') range: AuditDateRange,
    @Res() res: Response,
  ) {
    const result = await this.auditService.exportLoginHistory({
      search: search || undefined,
      status: status || undefined,
      range: range || undefined,
    });

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${result.filename}"`,
    );
    res.send(result.csv);
  }

  // =========================
  // SINGLE AUDIT LOG
  // =========================
  @Get(':id')
  @RequirePermissions('VIEW_AUDIT')
  findById(@Param('id', ParseUUIDPipe) id: string) {
    return this.auditService.findById(id);
  }

  // =========================
  // ALL AUDIT LOGS (Must be last due to :id param)
  // =========================
  @Get()
  @RequirePermissions('VIEW_AUDIT')
  findAll(
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(20), ParseIntPipe) limit: number,
    @Query('search') search?: string,
    @Query('action') action?: string,
    @Query('entityType') entityType?: string,
    @Query('username') username?: string,
    @Query('status') status?: string,
    @Query('range') range?: AuditDateRange,
  ) {
    return this.auditService.findAll({
      page,
      limit,
      search: search || undefined,
      action: action || undefined,
      entityType: entityType || undefined,
      username: username || undefined,
      status: status || undefined,
      range: range || undefined,
    });
  }
}
