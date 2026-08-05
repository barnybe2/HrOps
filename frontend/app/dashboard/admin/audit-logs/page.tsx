'use client';

import { useState } from 'react';
import RoleGuard from '@/components/auth/RoleGuard';
import PermissionGuard from '@/components/auth/PermissionGuard';
import AuditLogsTab from '@/components/audit/AuditLogsTab';
import LoginHistoryTab from '@/components/audit/LoginHistoryTab';
import { FileText, LogIn } from 'lucide-react';

type Tab = 'audit-logs' | 'login-history';

export default function AuditPage() {
  const [activeTab, setActiveTab] = useState<Tab>('audit-logs');

  return (
    <RoleGuard allowedRoles={['SUPER_ADMIN']}>
      <PermissionGuard permission="VIEW_AUDIT">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          {/* Page Header */}
          <div style={{ marginBottom: '4px' }}>
            <h1 style={{
              fontSize: '32px',
              fontWeight: '900',
              color: '#0a0f1a',
              margin: 0,
              marginBottom: '8px'
            }}>
              Audit & Logs
            </h1>
            <p style={{
              fontSize: '15px',
              color: '#334155',
              fontWeight: '500',
              margin: 0
            }}>
              View system audit logs and user login history
            </p>
          </div>

          {/* Tabs Navigation */}
          <div style={{
            backgroundColor: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: '12px',
            padding: '8px',
            display: 'inline-flex',
            gap: '8px',
            boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
            alignSelf: 'flex-start'
          }}>
            <button
              onClick={() => setActiveTab('audit-logs')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '12px 24px',
                borderRadius: '8px',
                fontSize: '13px',
                fontWeight: '700',
                border: 'none',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                backgroundColor: activeTab === 'audit-logs' ? '#0a0f1a' : 'transparent',
                color: activeTab === 'audit-logs' ? '#ffffff' : '#475569',
                whiteSpace: 'nowrap'
              }}
            >
              <FileText size={16} />
              Audit Logs
            </button>

            <button
              onClick={() => setActiveTab('login-history')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '12px 24px',
                borderRadius: '8px',
                fontSize: '13px',
                fontWeight: '700',
                border: 'none',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                backgroundColor: activeTab === 'login-history' ? '#0a0f1a' : 'transparent',
                color: activeTab === 'login-history' ? '#ffffff' : '#475569',
                whiteSpace: 'nowrap'
              }}
            >
              <LogIn size={16} />
              Login History
            </button>
          </div>

          {/* Tab Content */}
          <div>
            {activeTab === 'audit-logs' && <AuditLogsTab />}
            {activeTab === 'login-history' && <LoginHistoryTab />}
          </div>
        </div>
      </PermissionGuard>
    </RoleGuard>
  );
}