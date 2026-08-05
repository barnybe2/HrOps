'use client';

import { useEffect, useState, useCallback } from 'react';
import RoleGuard from '@/components/auth/RoleGuard';
import PermissionGuard from '@/components/auth/PermissionGuard';
import { dashboardService } from '@/services/dashboard.service';
import LoginStatusChart from '@/components/dashboard/health/LoginStatusChart';
import OverviewCards from '@/components/dashboard/health/OverviewCards';
import SecurityMetricsPanel from '@/components/dashboard/health/SecurityMetricsPanel';
import PendingActionsPanel from '@/components/dashboard/health/PendingActionsPanel';
import SessionMetricsPanel from '@/components/dashboard/health/SessionMetricsPanel';
import SystemInfoPanel from '@/components/dashboard/health/SystemInfoPanel';
import type {
  DashboardOverviewResponse,
  TrendRange,
  CardType,
} from '@/types/dashboard.types';

const ALLOWED_ROLES = ['SUPER_ADMIN'];
const REFRESH_INTERVAL_MS = 10000;

export default function AdminDashboard() {
  // State
  const [data, setData] = useState<DashboardOverviewResponse | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [trendRange, setTrendRange] = useState<TrendRange>('7d');

  // Load dashboard data
  const load = useCallback(
    async (showRefreshState = false) => {
      try {
        if (showRefreshState) {
          setIsRefreshing(true);
        }
        setError(null);

        const res = await dashboardService.getOverview(trendRange);
        setData(res);
        setLastUpdated(new Date());
      } catch (err) {
        console.error('Failed to load dashboard:', err);
        setError('Failed to load dashboard data');
      } finally {
        if (showRefreshState) {
          setIsRefreshing(false);
        }
      }
    },
    [trendRange]
  );

  // Manual refresh handler
  const handleManualRefresh = useCallback(() => {
    load(true);
  }, [load]);

  // Handle trend range change
  const handleTrendRangeChange = useCallback((range: TrendRange) => {
    setTrendRange(range);
  }, []);

  // Handle card click (for future drill-down modals)
  const handleCardClick = useCallback((card: CardType) => {
    // TODO: Open modal or navigate to detail view
    console.log('Card clicked:', card);
  }, []);

  // Initial load and polling
  useEffect(() => {
    load();
    const interval = setInterval(() => {
      load();
    }, REFRESH_INTERVAL_MS);

    return () => clearInterval(interval);
  }, [load]);

  // Error state (no data at all)
  if (error && !data) {
    return (
      <div
        style={{
          padding: '24px',
          fontSize: '14px',
          fontWeight: '500',
          color: '#dc2626',
          backgroundColor: '#fef2f2',
          borderRadius: '8px',
          border: '1px solid #fecaca',
        }}
      >
        {error}
      </div>
    );
  }

  // Loading state
  if (!data) {
    return (
      <div
        style={{
          padding: '24px',
          fontSize: '14px',
          fontWeight: '500',
          color: '#64748b',
        }}
      >
        Loading dashboard...
      </div>
    );
  }

  return (
    <RoleGuard allowedRoles={ALLOWED_ROLES}>
      <PermissionGuard permission="HEALTH_DASHBOARD_VIEW">
        <div style={{ padding: '0' }}>
          {/* Header */}
          <div style={{ marginBottom: '20px' }}>
            <h1
              style={{
                fontSize: '28px',
                fontWeight: '800',
                color: '#0f172a',
                margin: 0,
              }}
            >
              App Health Dashboard
            </h1>
            <p
              style={{
                fontSize: '14px',
                color: '#475569',
                margin: '4px 0 0 0',
              }}
            >
              Monitor system health, security events, and platform activity.
            </p>
          </div>

          {/* Error Banner (stale data warning) */}
          {error && data && (
            <div
              style={{
                marginBottom: '16px',
                padding: '12px 16px',
                fontSize: '13px',
                fontWeight: '500',
                color: '#d97706',
                backgroundColor: '#fffbeb',
                borderRadius: '8px',
                border: '1px solid #fde68a',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <span>Unable to refresh data. Showing last known state.</span>
              <button
                onClick={handleManualRefresh}
                style={{
                  padding: '4px 12px',
                  fontSize: '12px',
                  fontWeight: '600',
                  color: '#d97706',
                  backgroundColor: '#ffffff',
                  border: '1px solid #fde68a',
                  borderRadius: '6px',
                  cursor: 'pointer',
                }}
              >
                Retry
              </button>
            </div>
          )}

          {/* KPI Cards */}
          <OverviewCards
            activeUsers={data.overview.activeUsers}
            failedLoginsToday={data.overview.failedLoginsToday}
            lockedAccounts={data.overview.lockedAccounts}
            passwordChangesToday={data.overview.passwordChangesToday}
            onCardClick={handleCardClick}
          />

          {/* Login Activity Chart */}
          <div style={{ marginBottom: '20px' }}>
            <LoginStatusChart
              loginTrend={data.activity.loginTrend}
              trendRange={trendRange}
              onRangeChange={handleTrendRangeChange}
            />
          </div>

          {/* Middle Row - Security & Pending Actions */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '20px',
              marginBottom: '20px',
            }}
          >
            <SecurityMetricsPanel
              mustChangePassword={data.security.mustChangePassword}
              expiringPasswords={data.security.expiringPasswords}
              unverifiedEmails={data.security.unverifiedEmails}
              lockedAccounts={data.security.lockedAccounts}
              onCardClick={handleCardClick}
            />
            <PendingActionsPanel
              roleAssignments={data.pendingActions.roleAssignments}
              onCardClick={handleCardClick}
            />
          </div>

          {/* Bottom Row - Sessions & System Status */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '20px',
            }}
          >
            {/* Session Metrics */}
            <SessionMetricsPanel
              totalActive={data.sessions.totalActive}
              rememberMeSessions={data.sessions.rememberMeSessions}
              regularSessions={data.sessions.regularSessions}
              onCardClick={handleCardClick}
            />

            {/* System Status (Combined Infrastructure + System Info) */}
            <SystemInfoPanel
              system={data.system}
              infrastructure={data.infrastructure}
            />
          </div>
        </div>
      </PermissionGuard>
    </RoleGuard>
  );
}