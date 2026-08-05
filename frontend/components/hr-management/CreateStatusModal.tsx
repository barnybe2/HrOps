'use client';

import { useEffect, useState } from 'react';
import { X, Tag, Loader2 } from 'lucide-react';
import { createStatus, updateStatus } from '@/services/employee-management.service';

interface CreateStatusModalProps {
  open: boolean;
  status?: any;
  onClose: () => void;
  onSuccess: () => void;
}

export default function CreateStatusModal({
  open,
  status,
  onClose,
  onSuccess,
}: CreateStatusModalProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');
  const [isActive, setIsActive] = useState(true);

  const isEditing = !!status;

  useEffect(() => {
    if (open) {
      if (status) {
        setName(status.name || '');
        setCode(status.code || '');
        setDescription(status.description || '');
        setIsActive(status.is_active ?? true);
      } else {
        setName('');
        setCode('');
        setDescription('');
        setIsActive(true);
      }
    }
  }, [open, status]);

  // Auto-generate code from name
  useEffect(() => {
    if (!isEditing && name) {
      setCode(name.toUpperCase().replace(/\s+/g, '_'));
    }
  }, [name, isEditing]);

  const handleSave = async () => {
    setIsSubmitting(true);
    try {
      if (isEditing) {
        await updateStatus(status.id, {
          name,
          code,
          description: description || undefined,
          is_active: isActive,
        });
      } else {
        await createStatus({
          name,
          code,
          description: description || undefined,
          is_active: isActive,
        });
      }
      onSuccess();
    } catch (error: any) {
      console.error('Failed to save:', error);
      alert(error?.response?.data?.message || 'Failed to save status. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!open) return null;

  const isValid = name && code;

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
        width: '450px',
        maxWidth: '90%',
        maxHeight: '90vh',
        overflow: 'hidden',
        boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
      }}>
        {/* Header */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '20px',
          borderBottom: '1px solid #e2e8f0',
        }}>
          <h3 style={{
            fontSize: '18px',
            fontWeight: '800',
            color: '#0a0f1a',
            margin: 0,
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}>
            <Tag size={20} color="#f59e0b" />
            {isEditing ? 'Edit Status' : 'Create Status'}
          </h3>
          <button
            onClick={onClose}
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
        <div style={{ padding: '20px' }}>
          <div style={{ marginBottom: '20px' }}>
            <label style={labelStyle}>Status Name *</label>
            <input
              type="text"
              placeholder="e.g. On Probation"
              value={name}
              onChange={(e) => setName(e.target.value)}
              style={inputStyle}
            />
          </div>

          <div style={{ marginBottom: '20px' }}>
            <label style={labelStyle}>Status Code *</label>
            <input
              type="text"
              placeholder="e.g. ON_PROBATION"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              style={{ ...inputStyle, fontFamily: 'monospace' }}
            />
          </div>

          <div style={{ marginBottom: '20px' }}>
            <label style={labelStyle}>Description</label>
            <textarea
              placeholder="Brief description of this status..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              style={{ ...inputStyle, resize: 'vertical' }}
            />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              id="status-active"
              style={{ width: '16px', height: '16px', cursor: 'pointer' }}
            />
            <label htmlFor="status-active" style={{ fontSize: '13px', fontWeight: '600', color: '#1f2937', cursor: 'pointer' }}>
              Active
            </label>
          </div>
        </div>

        {/* Footer */}
        <div style={{
          display: 'flex',
          justifyContent: 'flex-end',
          gap: '12px',
          padding: '20px',
          borderTop: '1px solid #e2e8f0',
        }}>
          <button
            onClick={onClose}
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
            onClick={handleSave}
            disabled={isSubmitting || !isValid}
            style={{
              padding: '10px 24px',
              borderRadius: '8px',
              backgroundColor: isSubmitting || !isValid ? '#94a3b8' : '#f59e0b',
              color: '#ffffff',
              fontSize: '13px',
              fontWeight: '700',
              border: 'none',
              cursor: isSubmitting || !isValid ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            {isSubmitting && <Loader2 size={14} className="animate-spin" />}
            {isEditing ? 'Update Status' : 'Create Status'}
          </button>
        </div>
      </div>
    </div>
  );
}