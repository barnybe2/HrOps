'use client';

import { useState } from 'react';
import { resetPassword } from '@/services/user.service';
import { KeyRound, X, Loader2, AlertTriangle, CheckCircle, Eye, EyeOff } from 'lucide-react';

interface Props {
  open: boolean;
  onClose: () => void;
  userId: string;
  username?: string;
}

export default function ResetPasswordModal({ open, onClose, userId, username }: Props) {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const getPasswordStrength = (pwd: string): { label: string; color: string; percentage: number } => {
    if (pwd.length === 0) return { label: '', color: '#e2e8f0', percentage: 0 };
    if (pwd.length < 8) return { label: 'Too Short', color: '#dc2626', percentage: 20 };

    let score = 0;
    if (pwd.length >= 8) score++;
    if (pwd.length >= 12) score++;
    if (/[A-Z]/.test(pwd)) score++;
    if (/[0-9]/.test(pwd)) score++;
    if (/[^A-Za-z0-9]/.test(pwd)) score++;

    if (score <= 2) return { label: 'Weak', color: '#dc2626', percentage: 40 };
    if (score <= 3) return { label: 'Fair', color: '#d97706', percentage: 60 };
    if (score <= 4) return { label: 'Good', color: '#16a34a', percentage: 80 };
    return { label: 'Strong', color: '#059669', percentage: 100 };
  };

  const strength = getPasswordStrength(password);

  const handleReset = async () => {
    if (!password.trim() || password.length < 8) return;

    setIsLoading(true);
    setError(null);
    setSuccess(false);
    try {
      await resetPassword(userId, password);
      setSuccess(true);
      setTimeout(() => {
        setPassword('');
        setSuccess(false);
        onClose();
      }, 2000);
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to reset password');
    } finally {
      setIsLoading(false);
    }
  };

  const handleClose = () => {
    setPassword('');
    setError(null);
    setSuccess(false);
    onClose();
  };

  if (!open) return null;

  return (
    <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '20px' }} onClick={handleClose}>
      <div style={{ backgroundColor: '#ffffff', borderRadius: '12px', width: '100%', maxWidth: '450px', boxShadow: '0 20px 40px rgba(0,0,0,0.15)', overflow: 'hidden' }} onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '20px', borderBottom: '1px solid #e2e8f0' }}>
          <div>
            <h3 style={{ fontSize: '18px', fontWeight: '800', color: '#0f172a', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
              <KeyRound size={20} color="#d97706" />
              Reset Password
            </h3>
            {username && <p style={{ fontSize: '13px', color: '#64748b', margin: '4px 0 0 0' }}>For user: <strong style={{ color: '#0f172a' }}>@{username}</strong></p>}
          </div>
          <button onClick={handleClose} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '32px', height: '32px', borderRadius: '8px', border: '1px solid #e2e8f0', backgroundColor: '#ffffff', cursor: 'pointer' }}>
            <X size={16} style={{ color: '#64748b' }} />
          </button>
        </div>

        {/* Body */}
        <div style={{ padding: '20px' }}>
          {/* Warning */}
          <div style={{ padding: '12px', backgroundColor: '#fffbeb', borderRadius: '8px', border: '1px solid #fde68a', marginBottom: '16px', display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
            <AlertTriangle size={16} color="#d97706" style={{ flexShrink: 0, marginTop: '1px' }} />
            <p style={{ fontSize: '12px', color: '#92400e', margin: 0, lineHeight: 1.5 }}>
              This will force the user to change their password on next login and revoke all active sessions.
            </p>
          </div>

          {/* Success */}
          {success && (
            <div style={{ padding: '12px', backgroundColor: '#f0fdf4', borderRadius: '8px', border: '1px solid #bbf7d0', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <CheckCircle size={16} color="#16a34a" />
              <span style={{ fontSize: '13px', fontWeight: '600', color: '#166534' }}>Password reset successfully!</span>
            </div>
          )}

          {/* Error */}
          {error && (
            <div style={{ padding: '12px', backgroundColor: '#fef2f2', borderRadius: '8px', border: '1px solid #fecaca', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <AlertTriangle size={14} color="#dc2626" />
              <span style={{ fontSize: '12px', fontWeight: '600', color: '#991b1b' }}>{error}</span>
            </div>
          )}

          {/* Password Input */}
          <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#0f172a', textTransform: 'uppercase', letterSpacing: '0.03em', marginBottom: '8px' }}>
            Temporary Password
          </label>
          <div style={{ position: 'relative', marginBottom: '8px' }}>
            <input
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => { setPassword(e.target.value); setError(null); }}
              placeholder="Enter temporary password (min 8 chars)"
              style={{ width: '100%', border: '1px solid #d1d5db', borderRadius: '8px', padding: '12px 44px 12px 12px', fontSize: '13px', fontWeight: '500', color: '#0f172a', outline: 'none', backgroundColor: '#ffffff', boxSizing: 'border-box' }}
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', padding: 0, display: 'flex' }}
            >
              {showPassword ? <EyeOff size={16} color="#64748b" /> : <Eye size={16} color="#64748b" />}
            </button>
          </div>

          {/* Strength Indicator */}
          {password.length > 0 && (
            <div>
              <div style={{ height: '4px', backgroundColor: '#e2e8f0', borderRadius: '2px', overflow: 'hidden', marginBottom: '4px' }}>
                <div style={{ height: '100%', width: `${strength.percentage}%`, backgroundColor: strength.color, borderRadius: '2px', transition: 'all 0.3s ease' }} />
              </div>
              <p style={{ fontSize: '11px', fontWeight: '600', color: strength.color, margin: 0, textAlign: 'right' }}>{strength.label}</p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', padding: '16px 20px', borderTop: '1px solid #e2e8f0' }}>
          <button onClick={handleClose} style={{ padding: '10px 20px', border: '1px solid #d1d5db', borderRadius: '8px', backgroundColor: '#ffffff', fontSize: '13px', fontWeight: '600', color: '#374151', cursor: 'pointer' }}>Cancel</button>
          <button onClick={handleReset} disabled={isLoading || password.length < 8 || success} style={{ padding: '10px 20px', borderRadius: '8px', backgroundColor: isLoading || password.length < 8 || success ? '#94a3b8' : '#dc2626', color: '#ffffff', fontSize: '13px', fontWeight: '700', border: 'none', cursor: isLoading || password.length < 8 || success ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}>
            {isLoading ? <><Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} />Resetting...</> : 'Reset Password'}
          </button>
        </div>
      </div>

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}