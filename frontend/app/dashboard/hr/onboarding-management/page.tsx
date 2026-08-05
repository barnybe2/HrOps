'use client';

import { useState } from 'react';
import RoleGuard from '@/components/auth/RoleGuard';
import PermissionGuard from '@/components/auth/PermissionGuard';
import ConfigurationsTab from '@/components/onboarding-management/ConfigurationsTab';
import TaskTypesTab from '@/components/onboarding-management/TaskTypesTab';
import ReviewTemplatesTab from '@/components/onboarding-management/ReviewTemplatesTab';
import ProgramsTab from '@/components/onboarding-management/ProgramsTab';

import { Settings, ListChecks, ClipboardList, CalendarRange } from 'lucide-react';

type Tab = 'configurations' | 'task-types' | 'review-templates' | 'programs';

const TABS: Array<{ key: Tab; label: string; icon: any }> = [
  { key: 'configurations', label: 'Configurations', icon: Settings },
  { key: 'task-types', label: 'Task Types', icon: ListChecks },
  { key: 'review-templates', label: 'Review Templates', icon: ClipboardList },
  { key: 'programs', label: 'Onboarding Programs', icon: CalendarRange },
];

export default function OnboardingManagementPage() {
  const [activeTab, setActiveTab] = useState<Tab>('configurations');

  return (
    <RoleGuard allowedRoles={['HR_ADMIN']}>
      <PermissionGuard permission="VIEW_ONBOARDING">
        <div className="flex flex-col gap-4">
          <div>
            <h1 className="text-[22px] font-extrabold text-[#0a0f1a] tracking-tight leading-tight">
              Onboarding Management
            </h1>
            <p className="text-[13px] text-slate-500 font-medium mt-1">
              Configure statuses, priorities, task types, review templates, and onboarding programs
            </p>
          </div>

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

          {activeTab === 'configurations' && <ConfigurationsTab />}
          {activeTab === 'task-types' && <TaskTypesTab />}
          {activeTab === 'review-templates' && <ReviewTemplatesTab />}
          {activeTab === 'programs' && <ProgramsTab />}
        </div>
      </PermissionGuard>
    </RoleGuard>
  );
}