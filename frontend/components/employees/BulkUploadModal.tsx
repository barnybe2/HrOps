'use client';

import { useState, useRef, useMemo } from 'react';
import {
  bulkUploadEmployees,
  validateBulkUpload,
  commitBulkUpload,
  downloadBulkUploadTemplate,
} from '@/services/employee.service';
import {
  Upload,
  X,
  FileSpreadsheet,
  Loader2,
  CheckCircle,
  XCircle,
  AlertCircle,
  Edit3,
  Save,
  RotateCcw,
  Download,
} from 'lucide-react';

interface BulkUploadModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

type ValidationRow = {
  row: number;
  data: Record<string, any>;
  isValid: boolean;
  errors: { row: number; field?: string; message: string; type: 'ERROR' | 'WARNING' }[];
};

type ViewState = 'upload' | 'validating' | 'preview' | 'importing' | 'result';

const COLUMNS: { key: string; label: string; width: number; required?: boolean }[] = [
  { key: 'first_name', label: 'First Name', width: 120, required: true },
  { key: 'middle_name', label: 'Middle Name', width: 120 },
  { key: 'last_name', label: 'Last Name', width: 120, required: true },
  { key: 'gender', label: 'Gender', width: 80 },
  { key: 'birth_date', label: 'Birth Date', width: 110 },
  { key: 'email', label: 'Email', width: 180 },
  { key: 'phone_number', label: 'Phone', width: 130 },
  { key: 'national_id', label: 'National ID', width: 120 },
  { key: 'address', label: 'Address', width: 150 },
  { key: 'emergency_contact_name', label: 'Emergency Contact', width: 150 },
  { key: 'emergency_contact_phone', label: 'Emergency Phone', width: 140 },
  { key: 'hire_date', label: 'Hire Date', width: 110, required: true },
  { key: 'probation_end_date', label: 'Probation End', width: 120 },
  { key: 'organization_node', label: 'Organization Node', width: 220, required: true },
  { key: 'organization_role_type', label: 'Role Type', width: 220, required: true },
  { key: 'current_position', label: 'Position', width: 220, required: true },
  { key: 'supervisor', label: 'Supervisor', width: 220 },
  { key: 'employee_status', label: 'Employee Status', width: 220 },
  { key: 'manual_employee_code', label: 'Manual Code', width: 120 },
  { key: 'hire_type', label: 'Hire Type', width: 110 },
  { key: 'tin_number', label: 'TIN', width: 100 },
  { key: 'pension_number', label: 'Pension', width: 120 },
];

export default function BulkUploadModal({
  open,
  onClose,
  onSuccess,
}: BulkUploadModalProps) {
  const [file, setFile] = useState<File | null>(null);
  const [view, setView] = useState<ViewState>('upload');
  const [rows, setRows] = useState<ValidationRow[]>([]);
  const [result, setResult] = useState<any>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const validRows = useMemo(() => rows.filter((r) => r.isValid), [rows]);

  if (!open) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      if (
        !selectedFile.name.endsWith('.xlsx') &&
        !selectedFile.name.endsWith('.xls')
      ) {
        alert('Please upload an Excel file (.xlsx or .xls)');
        return;
      }
      setFile(selectedFile);
      setRows([]);
      setResult(null);
      setView('upload');
    }
  };

  const handleValidate = async () => {
    if (!file) return;
    setView('validating');
    try {
      const data = await validateBulkUpload(file);
      setRows(data.rows || []);
      setView('preview');
    } catch (error: any) {
      console.error('Validation failed:', error);
      alert(error?.response?.data?.message || 'Validation failed.');
      setView('upload');
    }
  };

  const handleCellChange = (rowIndex: number, key: string, value: string) => {
    setRows((prev) => {
      const next = [...prev];
      next[rowIndex] = {
        ...next[rowIndex],
        data: { ...next[rowIndex].data, [key]: value },
      };
      next[rowIndex].errors = next[rowIndex].errors.filter(
        (e) => e.type === 'WARNING' || e.field === 'system',
      );
      next[rowIndex].isValid = !next[rowIndex].errors.some((e) => e.type === 'ERROR');
      return next;
    });
  };

  const handleCommit = async () => {
    if (validRows.length === 0) {
      alert('No valid rows to import.');
      return;
    }
    setView('importing');
    try {
      const data = await commitBulkUpload(validRows.map((r) => r.data));
      setResult(data);
      setView('result');
      if (data.imported > 0) {
        onSuccess();
      }
    } catch (error: any) {
      console.error('Commit failed:', error);
      alert(error?.response?.data?.message || 'Import failed.');
      setView('preview');
    }
  };

  const handleUseLegacyUpload = async () => {
    if (!file) return;
    setView('importing');
    try {
      const data = await bulkUploadEmployees(file);
      setResult(data);
      setView('result');
      if (data.imported > 0) {
        onSuccess();
      }
    } catch (error: any) {
      console.error('Upload failed:', error);
      alert(error?.response?.data?.message || 'Upload failed.');
      setView('upload');
    }
  };

  const handleClose = () => {
    setFile(null);
    setRows([]);
    setResult(null);
    setView('upload');
    onClose();
  };

  const renderUploadView = () => (
    <>
      <div
        style={{
          display: 'flex',
          justifyContent: 'flex-end',
          marginBottom: '16px',
        }}
      >
        <button
          onClick={downloadBulkUploadTemplate}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            padding: '8px 12px',
            borderRadius: '6px',
            backgroundColor: '#f0f7ff',
            color: '#2563eb',
            fontSize: '12px',
            fontWeight: 600,
            border: '1px solid #bfdbfe',
            cursor: 'pointer',
          }}
        >
          <Download size={14} />
          Download Template
        </button>
      </div>

      <div
        onClick={() => fileInputRef.current?.click()}
        style={{
          border: '2px dashed #d1d5db',
          borderRadius: '12px',
          padding: '40px 20px',
          textAlign: 'center',
          cursor: 'pointer',
          backgroundColor: file ? '#f0fdf4' : '#f8fafc',
          transition: 'all 0.2s ease',
          marginBottom: '20px',
        }}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".xlsx,.xls"
          onChange={handleFileChange}
          style={{ display: 'none' }}
        />
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '12px',
          }}
        >
          <div
            style={{
              width: '56px',
              height: '56px',
              borderRadius: '12px',
              backgroundColor: file ? '#dcfce7' : '#dbeafe',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <FileSpreadsheet size={28} color={file ? '#16a34a' : '#2563eb'} />
          </div>
          {file ? (
            <>
              <p
                style={{
                  margin: 0,
                  fontSize: '14px',
                  fontWeight: '600',
                  color: '#16a34a',
                }}
              >
                {file.name}
              </p>
              <p
                style={{
                  margin: 0,
                  fontSize: '12px',
                  color: '#64748b',
                }}
              >
                {(file.size / 1024).toFixed(1)} KB • Click to change file
              </p>
            </>
          ) : (
            <>
              <p
                style={{
                  margin: 0,
                  fontSize: '14px',
                  fontWeight: '600',
                  color: '#1f2937',
                }}
              >
                Click to upload Excel file
              </p>
              <p
                style={{
                  margin: 0,
                  fontSize: '12px',
                  color: '#64748b',
                }}
              >
                Supported formats: .xlsx, .xls
              </p>
            </>
          )}
        </div>
      </div>

      <div
        style={{
          padding: '16px',
          backgroundColor: '#fffbeb',
          borderRadius: '8px',
          border: '1px solid #fde68a',
          marginBottom: '20px',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            marginBottom: '8px',
          }}
        >
          <AlertCircle size={16} color="#d97706" />
          <p
            style={{
              margin: 0,
              fontSize: '12px',
              fontWeight: '700',
              color: '#92400e',
            }}
          >
            Required Excel Columns
          </p>
        </div>
        <p
          style={{
            margin: 0,
            fontSize: '11px',
            color: '#92400e',
            lineHeight: 1.6,
          }}
        >
          <strong>Required:</strong> First Name, Last Name, Hire Date,
          Organization Node, Role Type, Position
        </p>
        <p
          style={{
            margin: '8px 0 0 0',
            fontSize: '11px',
            color: '#b45309',
            lineHeight: 1.6,
          }}
        >
          <strong>Optional:</strong> Middle Name, Gender, Birth Date, Email,
          Phone, National ID, Address, Emergency Contact Name, Emergency
          Contact Phone, Probation End Date, Supervisor, Employee Status,
          Manual Code, Hire Type, TIN Number, Pension Number
        </p>
        <p
          style={{
            margin: '8px 0 0 0',
            fontSize: '11px',
            color: '#b45309',
            lineHeight: 1.6,
          }}
        >
          Use the lookup sheets in the downloaded template to copy names/codes.
          No UUIDs are required.
        </p>
      </div>
    </>
  );

  const renderPreviewView = () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr 1fr',
          gap: '12px',
        }}
      >
        <div
          style={{
            padding: '16px',
            borderRadius: '8px',
            backgroundColor: '#f0f7ff',
            border: '1px solid #e2e8f0',
            textAlign: 'center',
          }}
        >
          <p
            style={{
              margin: 0,
              fontSize: '11px',
              fontWeight: '700',
              color: '#64748b',
              textTransform: 'uppercase',
            }}
          >
            Total
          </p>
          <p
            style={{
              margin: '4px 0 0 0',
              fontSize: '24px',
              fontWeight: '900',
              color: '#0a0f1a',
            }}
          >
            {rows.length}
          </p>
        </div>
        <div
          style={{
            padding: '16px',
            borderRadius: '8px',
            backgroundColor: '#f0fdf4',
            border: '1px solid #bbf7d0',
            textAlign: 'center',
          }}
        >
          <p
            style={{
              margin: 0,
              fontSize: '11px',
              fontWeight: '700',
              color: '#16a34a',
              textTransform: 'uppercase',
            }}
          >
            Valid
          </p>
          <p
            style={{
              margin: '4px 0 0 0',
              fontSize: '24px',
              fontWeight: '900',
              color: '#16a34a',
            }}
          >
            {validRows.length}
          </p>
        </div>
        <div
          style={{
            padding: '16px',
            borderRadius: '8px',
            backgroundColor: '#fef2f2',
            border: '1px solid #fecaca',
            textAlign: 'center',
          }}
        >
          <p
            style={{
              margin: 0,
              fontSize: '11px',
              fontWeight: '700',
              color: '#dc2626',
              textTransform: 'uppercase',
            }}
          >
            Invalid
          </p>
          <p
            style={{
              margin: '4px 0 0 0',
              fontSize: '24px',
              fontWeight: '900',
              color: '#dc2626',
            }}
          >
            {rows.length - validRows.length}
          </p>
        </div>
      </div>

      <p style={{ margin: 0, fontSize: '12px', color: '#64748b' }}>
        <Edit3 size={12} style={{ display: 'inline', marginRight: '6px' }} />
        Edit cells below to fix errors, then click <strong>Import Valid Rows</strong>.
        Invalid rows will be skipped.
      </p>

      <div
        style={{
          overflow: 'auto',
          border: '1px solid #e2e8f0',
          borderRadius: '8px',
          maxHeight: '320px',
        }}
      >
        <table style={{ borderCollapse: 'collapse', width: 'max-content' }}>
          <thead style={{ position: 'sticky', top: 0, zIndex: 1 }}>
            <tr style={{ backgroundColor: '#f1f5f9' }}>
              <th
                style={{
                  padding: '8px 12px',
                  fontSize: '11px',
                  fontWeight: '700',
                  color: '#475569',
                  borderBottom: '1px solid #e2e8f0',
                  textAlign: 'left',
                  whiteSpace: 'nowrap',
                }}
              >
                Row
              </th>
              {COLUMNS.map((col) => (
                <th
                  key={col.key}
                  style={{
                    padding: '8px 12px',
                    fontSize: '11px',
                    fontWeight: '700',
                    color: '#475569',
                    borderBottom: '1px solid #e2e8f0',
                    textAlign: 'left',
                    whiteSpace: 'nowrap',
                    minWidth: col.width,
                  }}
                >
                  {col.label}
                  {col.required && (
                    <span style={{ color: '#dc2626', marginLeft: '4px' }}>*</span>
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, idx) => {
              const errorFields = new Set(
                r.errors
                  .filter((e) => e.type === 'ERROR' && e.field)
                  .map((e) => e.field!.toLowerCase().replace(/\s+/g, '_').split('/')[0])
              );
              return (
                <tr key={idx} style={{ backgroundColor: idx % 2 === 0 ? '#fff' : '#f8fafc' }}>
                  <td
                    style={{
                      padding: '6px 12px',
                      fontSize: '11px',
                      color: '#64748b',
                      borderBottom: '1px solid #f1f5f9',
                    }}
                  >
                    {r.row}
                    {!r.isValid && (
                      <XCircle
                        size={12}
                        color="#dc2626"
                        style={{ marginLeft: '6px', verticalAlign: 'middle' }}
                      />
                    )}
                    {r.isValid && (
                      <CheckCircle
                        size={12}
                        color="#16a34a"
                        style={{ marginLeft: '6px', verticalAlign: 'middle' }}
                      />
                    )}
                  </td>
                  {COLUMNS.map((col) => {
                    const fieldKey = col.key;
                    const hasError = errorFields.has(fieldKey);
                    return (
                      <td
                        key={col.key}
                        style={{
                          padding: '4px 6px',
                          borderBottom: '1px solid #f1f5f9',
                          backgroundColor: hasError ? '#fef2f2' : undefined,
                        }}
                      >
                        <input
                          type="text"
                          value={r.data[fieldKey] || ''}
                          onChange={(e) =>
                            handleCellChange(idx, fieldKey, e.target.value)
                          }
                          style={{
                            width: `${col.width - 12}px`,
                            minWidth: '60px',
                            padding: '4px 6px',
                            fontSize: '11px',
                            border: hasError ? '1px solid #fca5a5' : '1px solid transparent',
                            borderRadius: '4px',
                            backgroundColor: 'transparent',
                            outline: 'none',
                            color: '#1f2937',
                          }}
                          title={r.errors
                            .filter((e) => e.type === 'ERROR')
                            .map((e) => e.message)
                            .join('\n')}
                        />
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {rows.some((r) => !r.isValid) && (
        <div
          style={{
            padding: '12px',
            backgroundColor: '#fef2f2',
            border: '1px solid #fecaca',
            borderRadius: '8px',
          }}
        >
          <p
            style={{
              margin: '0 0 8px 0',
              fontSize: '12px',
              fontWeight: '700',
              color: '#dc2626',
            }}
          >
            Errors to fix
          </p>
          <div style={{ maxHeight: '120px', overflowY: 'auto' }}>
            {rows
              .filter((r) => !r.isValid)
              .flatMap((r) =>
                r.errors
                  .filter((e) => e.type === 'ERROR')
                  .map((e, i) => (
                    <div
                      key={`${r.row}-${i}`}
                      style={{ fontSize: '11px', color: '#991b1b', marginBottom: '4px' }}
                    >
                      Row {r.row}: {e.message}
                    </div>
                  )),
              )}
          </div>
        </div>
      )}
    </div>
  );

  const renderResultView = () => (
    <div>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr 1fr',
          gap: '12px',
          marginBottom: '20px',
        }}
      >
        <div
          style={{
            padding: '16px',
            borderRadius: '8px',
            backgroundColor: '#f0f7ff',
            border: '1px solid #e2e8f0',
            textAlign: 'center',
          }}
        >
          <p
            style={{
              margin: 0,
              fontSize: '11px',
              fontWeight: '700',
              color: '#64748b',
              textTransform: 'uppercase',
            }}
          >
            Total
          </p>
          <p
            style={{
              margin: '4px 0 0 0',
              fontSize: '24px',
              fontWeight: '900',
              color: '#0a0f1a',
            }}
          >
            {result.total}
          </p>
        </div>
        <div
          style={{
            padding: '16px',
            borderRadius: '8px',
            backgroundColor: '#f0fdf4',
            border: '1px solid #bbf7d0',
            textAlign: 'center',
          }}
        >
          <p
            style={{
              margin: 0,
              fontSize: '11px',
              fontWeight: '700',
              color: '#16a34a',
              textTransform: 'uppercase',
            }}
          >
            Imported
          </p>
          <p
            style={{
              margin: '4px 0 0 0',
              fontSize: '24px',
              fontWeight: '900',
              color: '#16a34a',
            }}
          >
            {result.imported}
          </p>
        </div>
        <div
          style={{
            padding: '16px',
            borderRadius: '8px',
            backgroundColor: '#fef2f2',
            border: '1px solid #fecaca',
            textAlign: 'center',
          }}
        >
          <p
            style={{
              margin: 0,
              fontSize: '11px',
              fontWeight: '700',
              color: '#dc2626',
              textTransform: 'uppercase',
            }}
          >
            Failed
          </p>
          <p
            style={{
              margin: '4px 0 0 0',
              fontSize: '24px',
              fontWeight: '900',
              color: '#dc2626',
            }}
          >
            {result.failed}
          </p>
        </div>
      </div>

      {result.success?.length > 0 && (
        <div style={{ marginBottom: '16px' }}>
          <p
            style={{
              margin: '0 0 8px 0',
              fontSize: '12px',
              fontWeight: '700',
              color: '#16a34a',
              textTransform: 'uppercase',
            }}
          >
            Successfully Imported
          </p>
          <div
            style={{
              maxHeight: '150px',
              overflowY: 'auto',
              borderRadius: '8px',
              border: '1px solid #bbf7d0',
              backgroundColor: '#f0fdf4',
            }}
          >
            {result.success.map((item: any, idx: number) => (
              <div
                key={idx}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '8px 12px',
                  borderBottom:
                    idx < result.success.length - 1
                      ? '1px solid #bbf7d0'
                      : 'none',
                  fontSize: '12px',
                }}
              >
                <CheckCircle size={14} color="#16a34a" />
                <span style={{ fontWeight: '600', color: '#1f2937' }}>
                  Row {item.row}:
                </span>
                <span style={{ color: '#475569' }}>{item.name}</span>
                <span style={{ color: '#94a3b8' }}>
                  ({item.employee_code})
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {result.failed?.length > 0 && (
        <div>
          <p
            style={{
              margin: '0 0 8px 0',
              fontSize: '12px',
              fontWeight: '700',
              color: '#dc2626',
              textTransform: 'uppercase',
            }}
          >
            Failed Rows
          </p>
          <div
            style={{
              maxHeight: '150px',
              overflowY: 'auto',
              borderRadius: '8px',
              border: '1px solid #fecaca',
              backgroundColor: '#fef2f2',
            }}
          >
            {result.failed.map((item: any, idx: number) => (
              <div
                key={idx}
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '8px',
                  padding: '8px 12px',
                  borderBottom:
                    idx < result.failed.length - 1
                      ? '1px solid #fecaca'
                      : 'none',
                  fontSize: '12px',
                }}
              >
                <XCircle
                  size={14}
                  color="#dc2626"
                  style={{ marginTop: '2px', flexShrink: 0 }}
                />
                <div>
                  <span style={{ fontWeight: '600', color: '#1f2937' }}>
                    Row {item.row}:
                  </span>
                  <span style={{ color: '#475569' }}>
                    {' '}
                    {item.name} —{' '}
                  </span>
                  <span style={{ color: '#dc2626' }}>{item.error}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.4)',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 1000,
      }}
    >
      <div
        style={{
          backgroundColor: '#ffffff',
          borderRadius: '12px',
          width: '960px',
          maxWidth: '96%',
          maxHeight: '90vh',
          overflow: 'hidden',
          boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        {/* Header */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '20px',
            borderBottom: '1px solid #e2e8f0',
          }}
        >
          <h3
            style={{
              fontSize: '18px',
              fontWeight: 800,
              color: '#0a0f1a',
              margin: 0,
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            <Upload size={20} color="#2563eb" />
            Bulk Upload Employees
          </h3>
          <button
            onClick={handleClose}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '32px',
              height: '32px',
              borderRadius: '8px',
              border: '1px solid #e2e8f0',
              backgroundColor: '#ffffff',
              cursor: 'pointer',
            }}
          >
            <X size={16} style={{ color: '#64748b' }} />
          </button>
        </div>

        {/* Body */}
        <div
          style={{
            padding: '20px',
            overflowY: 'auto',
            flex: 1,
          }}
        >
          {view === 'upload' && renderUploadView()}
          {view === 'validating' && (
            <div style={{ textAlign: 'center', padding: '60px 20px' }}>
              <Loader2 size={48} color="#2563eb" className="animate-spin" />
              <p style={{ marginTop: '16px', color: '#64748b', fontSize: '14px' }}>
                Scanning and validating file...
              </p>
            </div>
          )}
          {view === 'preview' && renderPreviewView()}
          {view === 'importing' && (
            <div style={{ textAlign: 'center', padding: '60px 20px' }}>
              <Loader2 size={48} color="#2563eb" className="animate-spin" />
              <p style={{ marginTop: '16px', color: '#64748b', fontSize: '14px' }}>
                Importing employees...
              </p>
            </div>
          )}
          {view === 'result' && renderResultView()}
        </div>

        {/* Footer */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            gap: '12px',
            padding: '20px',
            borderTop: '1px solid #e2e8f0',
          }}
        >
          <div>
            {view === 'upload' && file && (
              <button
                onClick={handleUseLegacyUpload}
                disabled={view === 'importing'}
                style={{
                  padding: '10px 16px',
                  borderRadius: '8px',
                  backgroundColor: '#f8fafc',
                  color: '#64748b',
                  fontSize: '12px',
                  fontWeight: 600,
                  border: '1px solid #e2e8f0',
                  cursor: 'pointer',
                }}
              >
                <RotateCcw size={12} style={{ display: 'inline', marginRight: '6px' }} />
                Direct Upload (Legacy)
              </button>
            )}
          </div>

          <div style={{ display: 'flex', gap: '12px' }}>
            <button
              onClick={handleClose}
              style={{
                padding: '10px 24px',
                borderRadius: '8px',
                backgroundColor: '#ffffff',
                color: '#1e293b',
                fontSize: '13px',
                fontWeight: 700,
                border: '1px solid #cbd5e1',
                cursor: 'pointer',
              }}
            >
              {view === 'result' ? 'Close' : 'Cancel'}
            </button>

            {view === 'upload' && (
              <button
                onClick={handleValidate}
                disabled={!file || view === 'validating'}
                style={{
                  padding: '10px 24px',
                  borderRadius: '8px',
                  backgroundColor: !file ? '#94a3b8' : '#0a0f1a',
                  color: '#ffffff',
                  fontSize: '13px',
                  fontWeight: 700,
                  border: 'none',
                  cursor: !file ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                }}
              >
                {view === 'validating' && <Loader2 size={14} className="animate-spin" />}
                {view === 'validating' ? 'Validating...' : 'Validate & Preview'}
              </button>
            )}

            {view === 'preview' && (
              <button
                onClick={handleCommit}
                disabled={validRows.length === 0 || view === 'importing'}
                style={{
                  padding: '10px 24px',
                  borderRadius: '8px',
                  backgroundColor:
                    validRows.length === 0 ? '#94a3b8' : '#16a34a',
                  color: '#ffffff',
                  fontSize: '13px',
                  fontWeight: 700,
                  border: 'none',
                  cursor:
                    validRows.length === 0 ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                }}
              >
                <Save size={14} />
                Import Valid Rows ({validRows.length})
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}