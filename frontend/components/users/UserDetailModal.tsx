'use client';

import { useEffect, useState } from 'react';
import { getUserById } from '@/services/user.service';
import type { UserDetailRecord } from '@/types/user';
import {
  X,
  User,
  Mail,
  Phone,
  Briefcase,
  Building2,
  Calendar,
  Shield,
  Clock,
  Hash,
  MapPin,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Loader2,
  Wifi,
  KeyRound,
  UserCheck,
} from 'lucide-react';

interface Props {
  open: boolean;
  onClose: () => void;
  userId: string;
}

export default function UserDetailModal({ open, onClose, userId }: Props) {
  const [user, setUser] = useState<UserDetailRecord | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open && userId) {
      setIsLoading(true);
      setError(null);
      getUserById(userId)
        .then(setUser)
        .catch((err) => {
          console.error(err);
          setError('Failed to load user details');
        })
        .finally(() => setIsLoading(false));
    }
  }, [open, userId]);

  if (!open) return null;

  const InfoRow = ({ icon, label, value, mono }: { icon: React.ReactNode; label: string; value: string | null | undefined; mono?: boolean }) => (
    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', padding: '10px 0', borderBottom: '1px solid #f1f5f9' }}>
      <div style={{ flexShrink: 0, marginTop: '2px' }}>{icon}</div>
      <div style={{ flex: 1 }}>
        <p style={{ fontSize: '10px', fontWeight: '700', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em', margin: 0 }}>{label}</p>
        <p style={{ fontSize: '13px', fontWeight: '600', color: '#0f172a', margin: '2px 0 0 0', fontFamily: mono ? 'monospace' : 'inherit', wordBreak: 'break-all' }}>{value || '-'}</p>
      </div>
    </div>
  );

  const StatusBadge = ({ active, label }: { active: boolean; label: string }) => (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '4px 10px', borderRadius: '9999px',
      backgroundColor: active ? '#059669' : '#dc2626', fontSize: '11px', fontWeight: '700', color: '#ffffff',
    }}>
      {active ? <CheckCircle size={10} /> : <XCircle size={10} />}
      {label}
    </span>
  );

  return (
    <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000, padding: '20px' }} onClick={onClose}>
      <div style={{ backgroundColor: '#ffffff', borderRadius: '12px', width: '100%', maxWidth: '750px', maxHeight: '90vh', overflow: 'hidden', boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1)' }} onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '20px', borderBottom: '1px solid #e2e8f0' }}>
          <h3 style={{ fontSize: '18px', fontWeight: '800', color: '#0f172a', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
            <User size={20} color="#2563eb" />
            User Details
          </h3>
          <button onClick={onClose} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '32px', height: '32px', borderRadius: '8px', border: '1px solid #e2e8f0', backgroundColor: '#ffffff', cursor: 'pointer' }}>
            <X size={16} style={{ color: '#64748b' }} />
          </button>
        </div>

        {/* Body */}
        <div style={{ padding: '20px', overflowY: 'auto', maxHeight: 'calc(90vh - 140px)' }}>
          {isLoading && (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '60px 0', gap: '12px' }}>
              <Loader2 size={24} color="#2563eb" style={{ animation: 'spin 1s linear infinite' }} />
              <span style={{ fontSize: '14px', color: '#64748b' }}>Loading...</span>
            </div>
          )}

          {error && (
            <div style={{ padding: '20px', backgroundColor: '#fef2f2', borderRadius: '8px', border: '1px solid #fecaca', textAlign: 'center' }}>
              <p style={{ fontSize: '14px', color: '#dc2626', margin: 0 }}>{error}</p>
            </div>
          )}

          {user && !isLoading && (
            <>
              {/* Account Status Bar */}
              <div style={{ display: 'flex', gap: '8px', marginBottom: '20px', flexWrap: 'wrap' }}>
                <StatusBadge active={user.is_active} label={user.is_active ? 'Active' : 'Inactive'} />
                {user.is_locked && <StatusBadge active={false} label="Locked" />}
                <StatusBadge active={user.is_email_verified} label={user.is_email_verified ? 'Email Verified' : 'Email Unverified'} />
                {user.must_change_password && (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '4px 10px', borderRadius: '9999px', backgroundColor: '#d97706', fontSize: '11px', fontWeight: '700', color: '#ffffff' }}>
                    <KeyRound size={10} />
                    Must Change Password
                  </span>
                )}
              </div>

              {/* Two Column Layout */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                {/* Left: Account Info */}
                <div style={{ padding: '16px', backgroundColor: '#f8fafc', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
                  <h4 style={{ fontSize: '13px', fontWeight: '700', color: '#0f172a', margin: '0 0 12px 0', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Account Information</h4>
                  <InfoRow icon={<User size={12} color="#64748b" />} label="Username" value={user.username} />
                  <InfoRow icon={<Shield size={12} color="#64748b" />} label="Role" value={user.role?.name} />
                  <InfoRow icon={<Hash size={12} color="#64748b" />} label="Login Attempts" value={String(user.login_attempt_count)} />
                  <InfoRow icon={<Clock size={12} color="#64748b" />} label="Last Login" value={user.last_login_at ? new Date(user.last_login_at).toLocaleString() : 'Never'} />
                  <InfoRow icon={<Clock size={12} color="#64748b" />} label="Last Failed Login" value={user.last_failed_login_at ? new Date(user.last_failed_login_at).toLocaleString() : 'Never'} />
                  <InfoRow icon={<KeyRound size={12} color="#64748b" />} label="Password Changed" value={user.password_changed_at ? new Date(user.password_changed_at).toLocaleString() : 'Never'} />
                  <InfoRow icon={<Calendar size={12} color="#64748b" />} label="Password Expires" value={user.password_expires_at ? new Date(user.password_expires_at).toLocaleString() : 'No expiry'} />
                  <InfoRow icon={<Wifi size={12} color="#64748b" />} label="Active Sessions" value={String(user.sessions_count)} />
                  <InfoRow icon={<Calendar size={12} color="#64748b" />} label="Account Created" value={new Date(user.created_at).toLocaleString()} />
                </div>

                {/* Right: Employee Info */}
                <div style={{ padding: '16px', backgroundColor: '#f8fafc', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
                  <h4 style={{ fontSize: '13px', fontWeight: '700', color: '#0f172a', margin: '0 0 12px 0', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Employee Information</h4>
                  {user.employee_detail ? (
                    <>
                      <InfoRow icon={<Hash size={12} color="#64748b" />} label="Employee Code" value={user.employee_detail.employee_code} mono />
                      <InfoRow icon={<User size={12} color="#64748b" />} label="Full Name" value={user.employee_detail.full_name} />
                      <InfoRow icon={<Mail size={12} color="#64748b" />} label="Email" value={user.employee_detail.email} />
                      <InfoRow icon={<Phone size={12} color="#64748b" />} label="Phone" value={user.employee_detail.phone_number} />
                      <InfoRow icon={<Briefcase size={12} color="#64748b" />} label="Position" value={user.employee_detail.position} />
                      <InfoRow icon={<Building2 size={12} color="#64748b" />} label="Department" value={user.employee_detail.department} />
                      <InfoRow icon={<UserCheck size={12} color="#64748b" />} label="Supervisor" value={user.employee_detail.supervisor} />
                      <InfoRow icon={<UserCheck size={12} color="#64748b" />} label="Status" value={user.employee_detail.status} />
                      <InfoRow icon={<Calendar size={12} color="#64748b" />} label="Hire Date" value={user.employee_detail.hire_date ? new Date(user.employee_detail.hire_date).toLocaleDateString() : null} />
                      <InfoRow icon={<MapPin size={12} color="#64748b" />} label="Address" value={user.employee_detail.address} />
                      {user.employee_detail.emergency_contact_name && (
                        <InfoRow icon={<AlertTriangle size={12} color="#64748b" />} label="Emergency Contact" value={`${user.employee_detail.emergency_contact_name} (${user.employee_detail.emergency_contact_phone || '-'})`} />
                      )}
                    </>
                  ) : (
                    <p style={{ fontSize: '13px', color: '#64748b', textAlign: 'center', padding: '20px 0' }}>No employee data linked</p>
                  )}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', padding: '16px 20px', borderTop: '1px solid #e2e8f0' }}>
          <button onClick={onClose} style={{ padding: '10px 24px', borderRadius: '8px', backgroundColor: '#0f172a', color: '#ffffff', fontSize: '13px', fontWeight: '700', border: 'none', cursor: 'pointer' }}>
            Close
          </button>
        </div>
      </div>

      <style>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}