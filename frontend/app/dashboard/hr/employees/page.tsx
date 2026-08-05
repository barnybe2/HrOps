'use client';

import { useState } from 'react';
import RoleGuard from '@/components/auth/RoleGuard';
import PermissionGuard from '@/components/auth/PermissionGuard';
import EmployeeTable from '@/components/employees/EmployeeTable';
import BulkUploadModal from '@/components/employees/BulkUploadModal';
import CreateEmployeeModal from '@/components/employees/CreateEmployeeModal';
import ViewEmployeeModal from '@/components/employees/ViewEmployeeModal';
import { downloadBulkUploadTemplate } from '@/services/employee.service';
import { Plus, Upload, Download } from 'lucide-react';

export default function EmployeesPage() {
  const [showBulkUpload, setShowBulkUpload] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<any>(null);
  const [viewingEmployee, setViewingEmployee] = useState<any>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [isDownloading, setIsDownloading] = useState(false);

  const handleRefresh = () => {
    setRefreshKey((prev) => prev + 1);
  };

  const handleEdit = (emp: any) => {
    setEditingEmployee(emp);
    setShowCreateModal(true);
  };

  const handleView = (emp: any) => {
    setViewingEmployee(emp);
    setShowViewModal(true);
  };

  const handleCloseCreateModal = () => {
    setShowCreateModal(false);
    setEditingEmployee(null);
  };

  const handleCloseViewModal = () => {
    setShowViewModal(false);
    setViewingEmployee(null);
  };

  const handleDownloadTemplate = async () => {
    setIsDownloading(true);
    try {
      await downloadBulkUploadTemplate();
    } catch (error) {
      console.error('Failed to download template:', error);
      alert('Failed to download template. Please try again.');
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <RoleGuard allowedRoles={['HR_ADMIN']}>
      <PermissionGuard permission="VIEW_EMPLOYEE">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          {/* Page Header */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-start',
            }}
          >
            <div>
              <h1
                style={{
                  fontSize: '32px',
                  fontWeight: '900',
                  color: '#0a0f1a',
                  margin: 0,
                  marginBottom: '8px',
                }}
              >
                Employee Management
              </h1>
              <p
                style={{
                  fontSize: '15px',
                  color: '#334155',
                  fontWeight: '500',
                  margin: 0,
                }}
              >
                Manage employees, view details and handle bulk operations
              </p>
            </div>

            <div style={{ display: 'flex', gap: '12px' }}>
              <button
                onClick={handleDownloadTemplate}
                disabled={isDownloading}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '10px 24px',
                  borderRadius: '8px',
                  backgroundColor: '#ffffff',
                  color: '#1e293b',
                  fontSize: '13px',
                  fontWeight: '700',
                  border: '1px solid #cbd5e1',
                  cursor: isDownloading ? 'not-allowed' : 'pointer',
                  whiteSpace: 'nowrap',
                  opacity: isDownloading ? 0.6 : 1,
                }}
              >
                <Download size={16} />
                {isDownloading ? 'Downloading...' : 'Download Template'}
              </button>

              <button
                onClick={() => setShowBulkUpload(true)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '10px 24px',
                  borderRadius: '8px',
                  backgroundColor: '#ffffff',
                  color: '#1e293b',
                  fontSize: '13px',
                  fontWeight: '700',
                  border: '1px solid #cbd5e1',
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}
              >
                <Upload size={16} />
                Bulk Upload
              </button>

              <button
                onClick={() => {
                  setEditingEmployee(null);
                  setShowCreateModal(true);
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '10px 24px',
                  borderRadius: '8px',
                  backgroundColor: '#0f172a',
                  color: '#ffffff',
                  fontSize: '13px',
                  fontWeight: '700',
                  border: 'none',
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}
              >
                <Plus size={16} />
                New Employee
              </button>
            </div>
          </div>

          {/* Employee Table */}
          <EmployeeTable
            key={refreshKey}
            onEdit={handleEdit}
            onView={handleView}
          />

          {/* Bulk Upload Modal */}
          <BulkUploadModal
            open={showBulkUpload}
            onClose={() => setShowBulkUpload(false)}
            onSuccess={handleRefresh}
          />

          {/* Create/Edit Employee Modal */}
          <CreateEmployeeModal
            open={showCreateModal}
            employee={editingEmployee}
            onClose={handleCloseCreateModal}
            onSuccess={() => {
              handleCloseCreateModal();
              handleRefresh();
            }}
          />

          {/* View Employee Modal */}
          <ViewEmployeeModal
            open={showViewModal}
            employee={viewingEmployee}
            onClose={handleCloseViewModal}
            onEdit={(emp) => {
              handleCloseViewModal();
              handleEdit(emp);
            }}
          />
        </div>
      </PermissionGuard>
    </RoleGuard>
  );
}