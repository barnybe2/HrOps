'use client';

import { useState } from 'react';
import RoleGuard from '@/components/auth/RoleGuard';
import PermissionGuard from '@/components/auth/PermissionGuard';
import OrganizationTreeTab from '@/components/organization/OrganizationTreeTab';
import NodeTypesTab from '@/components/organization/NodeTypesTab';
import RoleTypesTab from '@/components/organization/RoleTypesTab';
import PositionsTab from '@/components/organization/PositionsTab';

import {
  Network,
  Building2,
  Users,
  Briefcase,
} from 'lucide-react';

type Tab = 'unit-categories' | 'structure' | 'role-types' | 'positions';

const TABS: Array<{ key: Tab; label: string; icon: any }> = [
  { key: 'unit-categories', label: 'Unit Categories', icon: Building2 },
  { key: 'structure', label: 'Organization Structure', icon: Network },
  { key: 'role-types', label: 'Leadership Roles', icon: Users },
  { key: 'positions', label: 'Job Positions', icon: Briefcase },
];

export default function OrganizationManagementPage() {
  const [activeTab, setActiveTab] = useState<Tab>('unit-categories');

  return (
    <RoleGuard allowedRoles={['HR_ADMIN']}>
      <PermissionGuard permission="VIEW_ORGANIZATIONS">
        <div className="flex flex-col gap-4">
          {/* Page Header */}
          <div>
            <h1 className="text-[22px] font-extrabold text-[#0a0f1a] tracking-tight leading-tight">
              Organization Management
            </h1>
            <p className="text-[13px] text-slate-500 font-medium mt-1">
              Manage organizational units, hierarchy levels, leadership roles and job positions
            </p>
          </div>

          {/* Pill Tabs */}
          <div className="inline-flex items-center gap-1 bg-slate-100 p-1 rounded-xl w-fit">
            {TABS.map((tab) => {
              const isActive = activeTab === tab.key;
              const Icon = tab.icon;

              return (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  className={`
                    flex items-center gap-2 px-4 py-2 text-[12.5px] font-medium
                    rounded-lg whitespace-nowrap transition-all duration-200 cursor-pointer border-none outline-none
                    ${isActive
                      ? 'bg-[#0a0f1a] text-white shadow-sm'
                      : 'bg-transparent text-slate-500 hover:text-slate-700 hover:bg-white/60'
                    }
                  `}
                >
                  <Icon
                    size={14}
                    className={`shrink-0 transition-colors duration-200 ${isActive ? 'text-blue-400' : 'text-slate-400'}`}
                  />
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Tab Content */}
          {activeTab === 'unit-categories' && <NodeTypesTab />}
          {activeTab === 'structure' && <OrganizationTreeTab />}
          {activeTab === 'role-types' && <RoleTypesTab />}
          {activeTab === 'positions' && <PositionsTab />}
        </div>
      </PermissionGuard>
    </RoleGuard>
  );
}