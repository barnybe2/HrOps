'use client';

import { useEffect, useState } from 'react';
import {
  Settings,
  FileText,
  ClipboardList,
  Archive,
} from 'lucide-react';
import RoleGuard from '@/components/auth/RoleGuard';
import PermissionGuard from '@/components/auth/PermissionGuard';

import {
  getServiceTypes,
  createServiceType,
  updateServiceType,
  deleteServiceType,
  type ServiceType,
  type CreateServiceTypeDto,
  type UpdateServiceTypeDto,
} from '@/services/service-types.service';
import {
  getServiceRequests,
  reviewServiceRequest,
  getDocumentArchive,
  type ServiceRequest,
  type ReviewServiceRequestDto,
} from '@/services/service-requests.service';
import {
  createDocumentTemplate,
  type DocumentTemplate,
  type UserInputField,
} from '@/services/document-templates.service';
import { generateDocument } from '@/services/document-generator.service';

import ServiceTypeTable from '@/components/service-management/ServiceTypeTable';
import CreateServiceTypeModal from '@/components/service-management/CreateServiceTypeModal';
import ServiceRequestTable from '@/components/service-management/ServiceRequestTable';
import ServiceRequestReviewModal from '@/components/service-management/ReviewRequestModal';
import ViewServiceRequestModal from '@/components/service-management/ViewServiceRequestModal';
import EmployeeRequestModal from '@/components/service-management/ServiceRequestModal';
import DocumentTemplateManagement from '@/components/service-management/DocumentTemplateManagement';
import UploadTemplateModal from '@/components/service-management/UploadTemplateModal';
import DocumentArchiveTable from '@/components/service-management/DocumentArchiveTable';

type Tab = 'service-types' | 'templates' | 'requests' | 'archive';

const TABS: Array<{ key: Tab; label: string; icon: any }> = [
  { key: 'service-types', label: 'Service Types', icon: Settings },
  { key: 'templates', label: 'Templates', icon: FileText },
  { key: 'requests', label: 'Requests', icon: ClipboardList },
  { key: 'archive', label: 'Document Archive', icon: Archive },
];

export default function ServiceManagementPage() {
  const [activeTab, setActiveTab] = useState<Tab>('service-types');
  const [loading, setLoading] = useState(true);

  const [serviceTypes, setServiceTypes] = useState<ServiceType[]>([]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingServiceType, setEditingServiceType] = useState<ServiceType | null>(null);

  const [requests, setRequests] = useState<ServiceRequest[]>([]);
  const [reviewingRequest, setReviewingRequest] = useState<ServiceRequest | null>(null);
  const [viewingRequest, setViewingRequest] = useState<ServiceRequest | null>(null);

  const [archiveCount, setArchiveCount] = useState(0);

  const [showUploadModal, setShowUploadModal] = useState(false);
  const [selectedServiceTypeForUpload, setSelectedServiceTypeForUpload] = useState<ServiceType | null>(null);

  const loadServiceTypes = async () => {
    try { const data = await getServiceTypes(true); setServiceTypes(data); }
    catch (error) { console.error('Failed to load service types:', error); }
  };

  const loadRequests = async () => {
    try { const data = await getServiceRequests(); setRequests(data); }
    catch (error) { console.error('Failed to load requests:', error); }
  };

  const loadArchiveCount = async () => {
    try { const { pagination } = await getDocumentArchive({ page: 1, pageSize: 1 }); setArchiveCount(pagination.total); }
    catch { /* silent */ }
  };

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      await Promise.all([loadServiceTypes(), loadRequests(), loadArchiveCount()]);
      setLoading(false);
    };
    loadData();
  }, []);

  const handleCreateServiceType = async (data: CreateServiceTypeDto | UpdateServiceTypeDto) => {
    if (editingServiceType) { await updateServiceType(editingServiceType.id, data); }
    else { await createServiceType(data as CreateServiceTypeDto); }
    await loadServiceTypes();
    setShowCreateModal(false);
    setEditingServiceType(null);
  };

  const handleDeleteServiceType = async (serviceType: ServiceType) => {
    if (confirm(`Are you sure you want to deactivate "${serviceType.name}"?`)) {
      await deleteServiceType(serviceType.id);
      await loadServiceTypes();
    }
  };

  const handleReviewRequest = async (id: string, data: ReviewServiceRequestDto) => {
    await reviewServiceRequest(id, data);
    if (data.status === 'APPROVED') {
      try { await generateDocument(id); }
      catch (genError: any) { console.error(`[ServiceManagement] Document generation failed for request ${id}:`, genError?.message || genError); }
    }
    await loadRequests();
    await loadArchiveCount();
    setReviewingRequest(null);
  };

  const handleViewRequest = (request: ServiceRequest) => { setViewingRequest(request); };

  const handleDownloadDocument = (request: ServiceRequest) => {
    if (request.generated_file_path) { window.open(`/api/service-requests/${request.id}/download`, '_blank'); }
  };

  const handleUploadTemplate = async (data: {
    service_type_id: string; template_name: string; template_code: string;
    is_default: boolean; requires_user_input?: boolean; user_input_fields?: UserInputField[]; file: File;
  }) => {
    await createDocumentTemplate(
      { service_type_id: data.service_type_id, template_name: data.template_name, template_code: data.template_code, is_default: data.is_default, requires_user_input: data.requires_user_input, user_input_fields: data.user_input_fields },
      data.file,
    );
    setShowUploadModal(false);
    setSelectedServiceTypeForUpload(null);
  };

  const handleOpenUploadModal = (serviceType: ServiceType) => {
    setSelectedServiceTypeForUpload(serviceType);
    setShowUploadModal(true);
  };

  const handleUploadVersion = (template: DocumentTemplate) => {
    const serviceType = serviceTypes.find((st) => st.id === template.service_type_id);
    if (serviceType) { setSelectedServiceTypeForUpload(serviceType); setShowUploadModal(true); }
  };

  const pendingRequestsCount = requests.filter(
    (r) => r.status === 'PENDING' || r.status === 'PENDING_HR_HEAD',
  ).length;

  return (
    <RoleGuard allowedRoles={['HR_ADMIN']}>
      <PermissionGuard permission="MANAGE_SERVICE_TYPES">
        <div className="flex flex-col gap-4">
          {/* Page Header */}
          <div>
            <h1 className="text-[22px] font-extrabold text-[#0a0f1a] tracking-tight leading-tight">
              Service Management
            </h1>
            <p className="text-[13px] text-slate-500 font-medium mt-1">
              Configure service types, manage templates, and process employee requests
            </p>
          </div>

          {/* Pill Tabs */}
          <div className="inline-flex items-center gap-1 bg-slate-100 p-1 rounded-xl w-fit">
            {TABS.map((tab) => {
              const isActive = activeTab === tab.key;
              const Icon = tab.icon;
              const showBadge =
                (tab.key === 'requests' && pendingRequestsCount > 0) ||
                (tab.key === 'archive' && archiveCount > 0);
              const badgeValue = tab.key === 'requests' ? pendingRequestsCount : archiveCount;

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
                  {showBadge && (
                    <span
                      className={`
                        px-1.5 rounded text-[10px] font-bold leading-4
                        ${tab.key === 'requests'
                          ? (isActive ? 'bg-red-500 text-white' : 'bg-red-50 text-red-600')
                          : (isActive ? 'bg-white/15 text-blue-300' : 'bg-slate-200 text-slate-600')
                        }
                      `}
                    >
                      {badgeValue}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Tab Content */}
          {activeTab === 'service-types' && (
            <ServiceTypeTable
              serviceTypes={serviceTypes}
              loading={loading}
              onCreate={() => { setEditingServiceType(null); setShowCreateModal(true); }}
              onEdit={(st) => { setEditingServiceType(st); setShowCreateModal(true); }}
              onDelete={handleDeleteServiceType}
              onManageTemplates={() => setActiveTab('templates')}
            />
          )}

          {activeTab === 'templates' && (
            <DocumentTemplateManagement
              serviceTypes={serviceTypes}
              onUploadTemplate={handleOpenUploadModal}
              onUploadVersion={handleUploadVersion}
            />
          )}

          {activeTab === 'requests' && (
            <ServiceRequestTable
              requests={requests}
              loading={loading}
              onReview={(req) => setReviewingRequest(req)}
              onView={handleViewRequest}
            />
          )}

          {activeTab === 'archive' && <DocumentArchiveTable />}
        </div>

        {/* Modals */}
        <CreateServiceTypeModal
          open={showCreateModal}
          serviceType={editingServiceType}
          onClose={() => { setShowCreateModal(false); setEditingServiceType(null); }}
          onSubmit={handleCreateServiceType}
        />

        <ServiceRequestReviewModal
          open={!!reviewingRequest}
          request={reviewingRequest}
          onClose={() => setReviewingRequest(null)}
          onSubmit={handleReviewRequest}
          onRevocationReviewed={async () => {
            await loadRequests();
            await loadArchiveCount();
            setReviewingRequest(null);
          }}
        />

        <ViewServiceRequestModal
          open={!!viewingRequest}
          request={viewingRequest}
          onClose={() => setViewingRequest(null)}
          onDownload={handleDownloadDocument}
        />

        <EmployeeRequestModal
          open={false}
          service={null}
          canRequestInfo={null}
          onClose={() => {}}
          onSubmit={async () => {}}
        />

        <UploadTemplateModal
          open={showUploadModal}
          serviceType={selectedServiceTypeForUpload}
          onClose={() => { setShowUploadModal(false); setSelectedServiceTypeForUpload(null); }}
          onSubmit={handleUploadTemplate}
        />
      </PermissionGuard>
    </RoleGuard>
  );
}