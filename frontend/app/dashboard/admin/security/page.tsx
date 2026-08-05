'use client';

import PermissionGuard from '@/components/auth/PermissionGuard';
import RoleGuard from '@/components/auth/RoleGuard';
import AssignPermissionsTab from '@/components/security/AssignPermissionsTab';
import PermissionsTab from '@/components/security/PermissionsTab';
import RolesTab from '@/components/security/RolesTab';
import { useState } from 'react';
import { Shield, Key, UserCog } from 'lucide-react';

type Tab =
  | 'roles'
  | 'permissions'
  | 'assign';

export default function SecurityPage() {
  const [activeTab, setActiveTab] =
    useState<Tab>('roles');
  const ALLOWED_ROLES = ['SUPER_ADMIN'];

  return (
    <RoleGuard allowedRoles={ALLOWED_ROLES}>
      <PermissionGuard permission="VIEW_ROLES">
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
              Security Management
            </h1>
            <p style={{
              fontSize: '15px',
              color: '#334155',
              fontWeight: '500',
              margin: 0
            }}>
              Manage roles, permissions and access control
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
              onClick={() => setActiveTab('roles')}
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
                backgroundColor: activeTab === 'roles' ? '#0a0f1a' : 'transparent',
                color: activeTab === 'roles' ? '#ffffff' : '#475569',
                whiteSpace: 'nowrap'
              }}
            >
              <Shield size={16} />
              Roles
            </button>

            <button
              onClick={() => setActiveTab('permissions')}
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
                backgroundColor: activeTab === 'permissions' ? '#0a0f1a' : 'transparent',
                color: activeTab === 'permissions' ? '#ffffff' : '#475569',
                whiteSpace: 'nowrap'
              }}
            >
              <Key size={16} />
              Permissions
            </button>

            <button
              onClick={() => setActiveTab('assign')}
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
                backgroundColor: activeTab === 'assign' ? '#0a0f1a' : 'transparent',
                color: activeTab === 'assign' ? '#ffffff' : '#475569',
                whiteSpace: 'nowrap'
              }}
            >
              <UserCog size={16} />
              Assign Permissions
            </button>
          </div>

          {/* Tab Content */}
          <div>
            {activeTab === 'roles' && <RolesTab />}
            {activeTab === 'permissions' && <PermissionsTab />}
            {activeTab === 'assign' && <AssignPermissionsTab />}
          </div>
        </div>
      </PermissionGuard>
    </RoleGuard>
  );
}
