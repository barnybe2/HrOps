import {
  Controller,
  Get,
  Query,
  Res,
  UseGuards,
  ParseIntPipe,
  DefaultValuePipe,
  BadRequestException,
} from '@nestjs/common';
import type { Response } from 'express';
import { DashboardService } from './dashboard.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { RequirePermissions } from '../auth/decorators/permissions.decorator';
import type {
  TrendRange,
  DashboardOverviewResponse,
  LoginTrendItem,
  CardType,
} from './dashboard.types';

@Controller('dashboard/admin')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@RequirePermissions('HEALTH_DASHBOARD_VIEW')
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  // =========================
  // OVERVIEW
  // =========================
  @Get('overview')
  async getAdminOverview(
    @Query('range') range?: TrendRange,
  ): Promise<DashboardOverviewResponse> {
    return this.dashboardService.getOverview({ range });
  }

  // =========================
  // LOGIN TREND
  // =========================
  @Get('login-trend')
  async getLoginTrend(
    @Query('range') range?: TrendRange,
  ): Promise<LoginTrendItem[]> {
    return this.dashboardService.getLoginTrend(range);
  }

  // =========================
  // CARD DETAILS
  // =========================
  @Get('details/activeUsers')
  async getActiveUsersDetail(
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(50), ParseIntPipe) limit: number,
    @Query('range') range?: TrendRange,
  ) {
    return this.dashboardService.getActiveUsersDetail({ page, limit, range });
  }

  @Get('details/inactiveUsers')
  async getInactiveUsersDetail(
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(50), ParseIntPipe) limit: number,
  ) {
    return this.dashboardService.getInactiveUsersDetail({ page, limit });
  }

  @Get('details/failedLogins')
  async getFailedLoginsDetail(
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(50), ParseIntPipe) limit: number,
    @Query('range') range?: TrendRange,
  ) {
    return this.dashboardService.getFailedLoginsDetail({ page, limit, range });
  }

  @Get('details/lockedAccounts')
  async getLockedAccountsDetail(
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(50), ParseIntPipe) limit: number,
  ) {
    return this.dashboardService.getLockedAccountsDetail({ page, limit });
  }

  @Get('details/passwordChanges')
  async getPasswordChangesDetail(
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(50), ParseIntPipe) limit: number,
    @Query('range') range?: TrendRange,
  ) {
    return this.dashboardService.getPasswordChangesDetail({
      page,
      limit,
      range,
    });
  }

  @Get('details/activeSessions')
  async getActiveSessionsDetail(
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(50), ParseIntPipe) limit: number,
    @Query('range') range?: TrendRange,
  ) {
    return this.dashboardService.getActiveSessionsDetail({
      page,
      limit,
      range,
    });
  }

  @Get('details/mustChangePassword')
  async getMustChangePasswordDetail(
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(50), ParseIntPipe) limit: number,
  ) {
    return this.dashboardService.getMustChangePasswordDetail({ page, limit });
  }

  @Get('details/expiringPasswords')
  async getExpiringPasswordsDetail(
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(50), ParseIntPipe) limit: number,
  ) {
    return this.dashboardService.getExpiringPasswordsDetail({ page, limit });
  }

  @Get('details/unverifiedEmails')
  async getUnverifiedEmailsDetail(
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(50), ParseIntPipe) limit: number,
  ) {
    return this.dashboardService.getUnverifiedEmailsDetail({ page, limit });
  }

  @Get('details/pendingRoleAssignments')
  async getPendingRoleAssignmentsDetail(
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(50), ParseIntPipe) limit: number,
    @Query('range') range?: TrendRange,
  ) {
    return this.dashboardService.getPendingRoleAssignmentsDetail({
      page,
      limit,
      range,
    });
  }

  // =========================
  // EXPORTS
  // =========================
  @Get('export/card')
  @RequirePermissions('HEALTH_DASHBOARD_EXPORT')
  async exportCardData(
    @Query('card') card: CardType,
    @Query('range') range: TrendRange = '7d',
    @Res() res: Response,
  ) {
    const validCards: CardType[] = [
      'activeUsers',
      'inactiveUsers',
      'failedLogins',
      'lockedAccounts',
      'passwordChanges',
      'activeSessions',
      'mustChangePassword',
      'expiringPasswords',
      'unverifiedEmails',
      'pendingRoleAssignments',
    ];

    if (!validCards.includes(card)) {
      throw new BadRequestException(`Invalid card type: ${card}`);
    }

    const result = await this.dashboardService.exportCardData(card, range);

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${result.filename}"`,
    );
    res.send(result.csv);
  }

  @Get('export/audit-logs')
  @RequirePermissions('HEALTH_DASHBOARD_EXPORT')
  async exportAuditLogs(
    @Query('search') search: string,
    @Query('action') action: string,
    @Res() res: Response,
  ) {
    const result = await this.dashboardService.exportAuditLogs(search, action);

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${result.filename}"`,
    );
    res.send(result.csv);
  }

  @Get('export/login-history')
  @RequirePermissions('HEALTH_DASHBOARD_EXPORT')
  async exportLoginHistory(
    @Query('status') status: string,
    @Query('range') range: TrendRange = '7d',
    @Res() res: Response,
  ) {
    const result = await this.dashboardService.exportLoginHistory(
      status,
      range,
    );

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${result.filename}"`,
    );
    res.send(result.csv);
  }
}
