'use client';

import { useState } from 'react';
import RoleGuard from '@/components/auth/RoleGuard';
import PermissionGuard from '@/components/auth/PermissionGuard';
import DocumentTypesTab from '@/components/documents/DocumentTypesTab';
import UploadDocumentsTab from '@/components/documents/UploadDocumentsTab';
import ReviewDocumentsTab from '@/components/documents/ReviewDocumentsTab';
import ApprovedDocumentsTab from '@/components/documents/ApprovedDocumentsTab';

import {
  FileText,
  Upload,
  ClipboardCheck,
  FolderSearch,
} from 'lucide-react';

type Tab = 'document-types' | 'upload' | 'review' | 'approved';

const TABS: Array<{ key: Tab; label: string; icon: any }> = [
  { key: 'document-types', label: 'Document Types', icon: FileText },
  { key: 'upload', label: 'Upload Documents', icon: Upload },
  { key: 'review', label: 'Review Documents', icon: ClipboardCheck },
  { key: 'approved', label: 'Document Archive', icon: FolderSearch },
];

export default function DocumentManagementPage() {
  const [activeTab, setActiveTab] = useState<Tab>('document-types');

  return (
    <RoleGuard allowedRoles={['HR_ADMIN']}>
      <PermissionGuard permission="VIEW_DOCUMENTS">
        <div className="flex flex-col gap-4">
          {/* Page Header */}
          <div>
            <h1 className="text-[22px] font-extrabold text-[#0a0f1a] tracking-tight leading-tight">
              Document Management
            </h1>
            <p className="text-[13px] text-slate-500 font-medium mt-1">
              Manage document types, upload documents for employees, and review submissions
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
          {activeTab === 'document-types' && <DocumentTypesTab />}
          {activeTab === 'upload' && <UploadDocumentsTab />}
          {activeTab === 'review' && <ReviewDocumentsTab />}
          {activeTab === 'approved' && <ApprovedDocumentsTab />}
        </div>
      </PermissionGuard>
    </RoleGuard>
  );
}