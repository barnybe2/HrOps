'use client';

import { useState } from 'react';
import RoleGuard from '@/components/auth/RoleGuard';
import PermissionGuard from '@/components/auth/PermissionGuard';
import SalaryManagementTab from '@/components/hr-management/SalaryManagementTab';
import PositionManagementTab from '@/components/hr-management/PositionManagementTab';
import EmployeeManagementTab from '@/components/hr-management/EmployeeManagementTab';

import {
  DollarSign,
  Briefcase,
  Users,
} from 'lucide-react';

type Tab = 'salary' | 'position' | 'employee';

const TABS: Array<{ key: Tab; label: string; icon: any }> = [
  { key: 'salary', label: 'Salary Management', icon: DollarSign },
  { key: 'position', label: 'Position Management', icon: Briefcase },
  { key: 'employee', label: 'Employee Management', icon: Users },
];

export default function HRManagementPage() {
  const [activeTab, setActiveTab] = useState<Tab>('salary');

  return (
    <RoleGuard allowedRoles={['HR_ADMIN']}>
      <PermissionGuard permission="VIEW_EMPLOYEE">
        <div className="flex flex-col gap-4">
          {/* Page Header */}
          <div>
            <h1 className="text-[22px] font-extrabold text-[#0a0f1a] tracking-tight leading-tight">
              HR Management
            </h1>
            <p className="text-[13px] text-slate-500 font-medium mt-1">
              Manage salaries, positions, and employee history records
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
          {activeTab === 'salary' && <SalaryManagementTab />}
          {activeTab === 'position' && <PositionManagementTab />}
          {activeTab === 'employee' && <EmployeeManagementTab />}
        </div>
      </PermissionGuard>
    </RoleGuard>
  );
}