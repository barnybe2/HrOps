'use client';

import { useEffect, useState, useRef } from 'react';
import {
  getDocumentTypes,
  getEmployeesForUpload,
  getDocumentsByEmployee,
  uploadDocument,
} from '@/services/document.service';
import {
  Search,
  Filter,
  Upload,
  FileText,
  User,
  Calendar,
  Loader2,
  CheckCircle,
  Clock,
  XCircle,
  Eye,
} from 'lucide-react';

export default function UploadDocumentsTab() {
  const [employees, setEmployees] = useState<any[]>([]);
  const [documentTypes, setDocumentTypes] = useState<any[]>([]);
  const [selectedEmployee, setSelectedEmployee] = useState<any>(null);
  const [employeeDocuments, setEmployeeDocuments] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingDocs, setIsLoadingDocs] = useState(false);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Upload form
  const [selectedDocTypeId, setSelectedDocTypeId] = useState('');
  const [documentNumber, setDocumentNumber] = useState('');
  const [issueDate, setIssueDate] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [remarks, setRemarks] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [empData, docTypeData] = await Promise.all([
        getEmployeesForUpload(),
        getDocumentTypes(),
      ]);
      setEmployees(empData);
      setDocumentTypes(docTypeData);
    } catch (error) {
      console.error('Failed to load data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSelectEmployee = async (employee: any) => {
    setSelectedEmployee(employee);
    setIsLoadingDocs(true);
    try {
      const docs = await getDocumentsByEmployee(employee.id);
      setEmployeeDocuments(docs);
    } catch (error) {
      console.error('Failed to load employee documents:', error);
      setEmployeeDocuments([]);
    } finally {
      setIsLoadingDocs(false);
    }
  };

  const handleUpload = async () => {
    if (!selectedEmployee || !selectedDocTypeId || !selectedFile) return;

    setIsSubmitting(true);
    try {
      await uploadDocument({
        employee_id: selectedEmployee.id,
        document_type_id: selectedDocTypeId,
        file: selectedFile,
        document_number: documentNumber || undefined,
        issue_date: issueDate || undefined,
        expiry_date: expiryDate || undefined,
        remarks: remarks || undefined,
      });

      // Refresh documents
      const docs = await getDocumentsByEmployee(selectedEmployee.id);
      setEmployeeDocuments(docs);

      // Reset form
      setShowUploadModal(false);
      setSelectedDocTypeId('');
      setDocumentNumber('');
      setIssueDate('');
      setExpiryDate('');
      setRemarks('');
      setSelectedFile(null);
    } catch (error: any) {
      console.error('Failed to upload:', error);
      alert(error?.response?.data?.message || 'Failed to upload document');
    } finally {
      setIsSubmitting(false);
    }
  };

  const filteredEmployees = employees.filter((emp) => {
    const searchLower = search.toLowerCase();
    return (
      emp.full_name?.toLowerCase().includes(searchLower) ||
      emp.first_name?.toLowerCase().includes(searchLower) ||
      emp.last_name?.toLowerCase().includes(searchLower) ||
      emp.employee_code?.toLowerCase().includes(searchLower)
    );
  });

  const getStatusBadge = (status: string) => {
    const styles: Record<string, { bg: string; color: string }> = {
      PENDING: { bg: '#fef3c7', color: '#92400e' },
      APPROVED: { bg: '#dcfce7', color: '#166534' },
      REJECTED: { bg: '#fee2e2', color: '#991b1b' },
    };
    const style = styles[status] || styles.PENDING;
    return (
      <span style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '4px',
        borderRadius: '9999px',
        backgroundColor: style.bg,
        padding: '5px 12px',
        fontSize: '11px',
        fontWeight: '700',
        color: style.color,
      }}>
        {status === 'PENDING' && <Clock size={12} />}
        {status === 'APPROVED' && <CheckCircle size={12} />}
        {status === 'REJECTED' && <XCircle size={12} />}
        {status}
      </span>
    );
  };

  const inputStyle = {
    width: '100%',
    border: '1px solid #d1d5db',
    borderRadius: '8px',
    padding: '10px 12px',
    fontSize: '13px',
    fontWeight: '500',
    color: '#000000',
    outline: 'none',
    backgroundColor: '#ffffff',
    boxSizing: 'border-box' as const,
  };

  const labelStyle = {
    display: 'block',
    fontSize: '12px',
    fontWeight: '700',
    color: '#1e293b',
    textTransform: 'uppercase' as const,
    letterSpacing: '0.03em',
    marginBottom: '8px',
  };

  return (
    <>
      <div style={{ display: 'grid', gridTemplateColumns: '350px 1fr', gap: '20px' }}>
        {/* Left Panel - Employee List */}
        <div style={{
          backgroundColor: '#ffffff',
          border: '1px solid #e2e8f0',
          borderRadius: '12px',
          boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
          overflow: 'hidden',
        }}>
          <div style={{ padding: '16px', borderBottom: '1px solid #e2e8f0' }}>
            <h3 style={{ fontSize: '14px', fontWeight: '700', color: '#0f172a', margin: '0 0 12px 0' }}>
              Select Employee
            </h3>
            <div style={{ position: 'relative' }}>
              <Search
                style={{
                  position: 'absolute',
                  left: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: '#94a3b8',
                }}
                size={14}
              />
              <input
                type="text"
                placeholder="Search employees..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={{ ...inputStyle, paddingLeft: '36px', fontSize: '12px' }}
              />
            </div>
          </div>

          <div style={{ maxHeight: '500px', overflowY: 'auto' }}>
            {isLoading ? (
              <div style={{ padding: '40px 20px', textAlign: 'center', color: '#64748b' }}>
                <Loader2 size={20} className="animate-spin" style={{ margin: '0 auto 8px' }} />
                Loading...
              </div>
            ) : filteredEmployees.length === 0 ? (
              <div style={{ padding: '40px 20px', textAlign: 'center', color: '#64748b', fontSize: '13px' }}>
                No employees found
              </div>
            ) : (
              filteredEmployees.map((emp) => (
                <div
                  key={emp.id}
                  onClick={() => handleSelectEmployee(emp)}
                  style={{
                    padding: '12px 16px',
                    borderBottom: '1px solid #e2e8f0',
                    cursor: 'pointer',
                    backgroundColor: selectedEmployee?.id === emp.id ? '#dbeafe' : 'transparent',
                    transition: 'background-color 0.2s',
                  }}
                  onMouseEnter={(e) => {
                    if (selectedEmployee?.id !== emp.id) {
                      e.currentTarget.style.backgroundColor = '#f8fafc';
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (selectedEmployee?.id !== emp.id) {
                      e.currentTarget.style.backgroundColor = 'transparent';
                    }
                  }}
                >
                  <p style={{ fontSize: '13px', fontWeight: '600', color: '#0f172a', margin: 0 }}>
                    {emp.full_name || `${emp.first_name} ${emp.last_name}`}
                  </p>
                  <p style={{ fontSize: '11px', color: '#64748b', margin: '4px 0 0 0' }}>
                    {emp.employee_code}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right Panel - Employee Documents */}
        <div style={{
          backgroundColor: '#ffffff',
          border: '1px solid #e2e8f0',
          borderRadius: '12px',
          boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
        }}>
          {!selectedEmployee ? (
            <div style={{
              padding: '80px 40px',
              textAlign: 'center',
              color: '#64748b',
            }}>
              <User size={48} style={{ margin: '0 auto 16px', opacity: 0.3 }} />
              <p style={{ fontSize: '14px', fontWeight: '500', margin: 0 }}>
                Select an employee to view and upload documents
              </p>
            </div>
          ) : (
            <>
              {/* Header */}
              <div style={{
                padding: '20px',
                borderBottom: '1px solid #e2e8f0',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}>
                <div>
                  <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#0f172a', margin: 0 }}>
                    {selectedEmployee.full_name || `${selectedEmployee.first_name} ${selectedEmployee.last_name}`}
                  </h3>
                  <p style={{ fontSize: '12px', color: '#64748b', margin: '4px 0 0 0' }}>
                    {selectedEmployee.employee_code} • {selectedEmployee.email || 'No email'}
                  </p>
                </div>
                <button
                  onClick={() => setShowUploadModal(true)}
                  style={{
                    padding: '10px 20px',
                    borderRadius: '8px',
                    backgroundColor: '#0f172a',
                    color: '#ffffff',
                    fontSize: '13px',
                    fontWeight: '700',
                    border: 'none',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                  }}
                >
                  <Upload size={16} />
                  Upload Document
                </button>
              </div>

              {/* Documents List */}
              <div style={{ padding: '20px' }}>
                {isLoadingDocs ? (
                  <div style={{ padding: '40px', textAlign: 'center', color: '#64748b' }}>
                    <Loader2 size={20} className="animate-spin" style={{ margin: '0 auto 8px' }} />
                    Loading documents...
                  </div>
                ) : employeeDocuments.length === 0 ? (
                  <div style={{ padding: '40px', textAlign: 'center', color: '#64748b' }}>
                    <FileText size={48} style={{ margin: '0 auto 16px', opacity: 0.3 }} />
                    <p style={{ fontSize: '14px', fontWeight: '500', margin: 0 }}>
                      No documents uploaded yet
                    </p>
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    {employeeDocuments.map((doc) => (
                      <div
                        key={doc.id}
                        style={{
                          padding: '16px',
                          border: '1px solid #e2e8f0',
                          borderRadius: '8px',
                          backgroundColor: '#f8fafc',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                          <div>
                            <p style={{ fontSize: '14px', fontWeight: '600', color: '#0f172a', margin: 0 }}>
                              {doc.document_types?.name}
                            </p>
                            <p style={{ fontSize: '12px', color: '#64748b', margin: '4px 0 0 0' }}>
                              {doc.file_name}
                            </p>
                            {doc.document_number && (
                              <p style={{ fontSize: '11px', color: '#64748b', margin: '4px 0 0 0' }}>
                                Doc #: {doc.document_number}
                              </p>
                            )}
                            {doc.expiry_date && (
                              <p style={{ fontSize: '11px', color: '#64748b', margin: '4px 0 0 0', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                <Calendar size={10} />
                                Expires: {new Date(doc.expiry_date).toLocaleDateString()}
                              </p>
                            )}
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            {getStatusBadge(doc.status)}
                          </div>
                        </div>
                        <div style={{ marginTop: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span style={{ fontSize: '11px', color: '#94a3b8' }}>
                            Uploaded: {new Date(doc.created_at).toLocaleDateString()} • Source: {doc.upload_source}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Upload Modal */}
      {showUploadModal && selectedEmployee && (
        <div style={{
          position: 'fixed',
          inset: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.4)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 1000,
        }}>
          <div style={{
            backgroundColor: '#ffffff',
            borderRadius: '12px',
            width: '500px',
            maxWidth: '90%',
            boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
          }}>
            <div style={{ padding: '20px', borderBottom: '1px solid #e2e8f0' }}>
              <h3 style={{ fontSize: '18px', fontWeight: '800', color: '#0a0f1a', margin: 0 }}>
                Upload Document
              </h3>
              <p style={{ fontSize: '12px', color: '#64748b', margin: '4px 0 0 0' }}>
                For: {selectedEmployee.full_name}
              </p>
            </div>

            <div style={{ padding: '20px' }}>
              <div style={{ marginBottom: '16px' }}>
                <label style={labelStyle}>Document Type *</label>
                <select
                  value={selectedDocTypeId}
                  onChange={(e) => setSelectedDocTypeId(e.target.value)}
                  style={inputStyle}
                >
                  <option value="">Select document type</option>
                  {documentTypes.map((type) => (
                    <option key={type.id} value={type.id}>
                      {type.name} {type.is_mandatory ? '(Required)' : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ marginBottom: '16px' }}>
                <label style={labelStyle}>File *</label>
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                  style={{ display: 'none' }}
                />
                <div
                  onClick={() => fileInputRef.current?.click()}
                  style={{
                    border: '2px dashed #d1d5db',
                    borderRadius: '8px',
                    padding: '20px',
                    textAlign: 'center',
                    cursor: 'pointer',
                    backgroundColor: '#f8fafc',
                  }}
                >
                  {selectedFile ? (
                    <p style={{ fontSize: '13px', fontWeight: '600', color: '#0f172a', margin: 0 }}>
                      {selectedFile.name}
                    </p>
                  ) : (
                    <>
                      <Upload size={24} style={{ color: '#94a3b8', margin: '0 auto 8px' }} />
                      <p style={{ fontSize: '13px', color: '#64748b', margin: 0 }}>
                        Click to select a file
                      </p>
                    </>
                  )}
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
                <div>
                  <label style={labelStyle}>Document Number</label>
                  <input
                    type="text"
                    value={documentNumber}
                    onChange={(e) => setDocumentNumber(e.target.value)}
                    placeholder="e.g., ID123456"
                    style={inputStyle}
                  />
                </div>
                <div>
                  <label style={labelStyle}>Issue Date</label>
                  <input
                    type="date"
                    value={issueDate}
                    onChange={(e) => setIssueDate(e.target.value)}
                    style={inputStyle}
                  />
                </div>
              </div>

              <div style={{ marginBottom: '16px' }}>
                <label style={labelStyle}>Expiry Date</label>
                <input
                  type="date"
                  value={expiryDate}
                  onChange={(e) => setExpiryDate(e.target.value)}
                  style={inputStyle}
                />
              </div>

              <div style={{ marginBottom: '16px' }}>
                <label style={labelStyle}>Remarks</label>
                <textarea
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="Optional notes..."
                  rows={2}
                  style={{ ...inputStyle, resize: 'vertical' }}
                />
              </div>
            </div>

            <div style={{
              display: 'flex',
              justifyContent: 'flex-end',
              gap: '12px',
              padding: '20px',
              borderTop: '1px solid #e2e8f0',
            }}>
              <button
                onClick={() => {
                  setShowUploadModal(false);
                  setSelectedDocTypeId('');
                  setSelectedFile(null);
                  setDocumentNumber('');
                  setIssueDate('');
                  setExpiryDate('');
                  setRemarks('');
                }}
                style={{
                  padding: '10px 24px',
                  borderRadius: '8px',
                  backgroundColor: '#ffffff',
                  color: '#1e293b',
                  fontSize: '13px',
                  fontWeight: '700',
                  border: '1px solid #cbd5e1',
                  cursor: 'pointer',
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleUpload}
                disabled={isSubmitting || !selectedDocTypeId || !selectedFile}
                style={{
                  padding: '10px 24px',
                  borderRadius: '8px',
                  backgroundColor: isSubmitting || !selectedDocTypeId || !selectedFile ? '#94a3b8' : '#0a0f1a',
                  color: '#ffffff',
                  fontSize: '13px',
                  fontWeight: '700',
                  border: 'none',
                  cursor: isSubmitting || !selectedDocTypeId || !selectedFile ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                }}
              >
                {isSubmitting && <Loader2 size={14} className="animate-spin" />}
                Upload
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}