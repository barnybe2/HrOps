'use client';

import { useState } from 'react';
import {
  X,
  KeyRound,
  Eye,
  EyeOff,
  Loader2,
  AlertCircle,
  CheckCircle,
  Shield,
  Lock,
  Info,
} from 'lucide-react';
import { api } from '@/lib/api';
import { logout } from '@/lib/auth';

interface ChangePasswordModalProps {
  open: boolean;
  onClose: () => void;
  /** If true, the user MUST change password (first login). Cannot close modal. */
  forced?: boolean;
}

interface PasswordStrength {
  score: number;
  label: string;
  color: string;
  bg: string;
}

function getPasswordStrength(password: string): PasswordStrength {
  let score = 0;
  if (password.length >= 8) score++;
  if (password.length >= 12) score++;
  if (/[A-Z]/.test(password)) score++;
  if (/[a-z]/.test(password)) score++;
  if (/[0-9]/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;

  if (score <= 2) return { score, label: 'Weak', color: '#dc2626', bg: 'rgba(220,38,38,0.15)' };
  if (score <= 3) return { score, label: 'Fair', color: '#d97706', bg: 'rgba(217,119,6,0.15)' };
  if (score <= 4) return { score, label: 'Good', color: '#2563eb', bg: 'rgba(37,99,235,0.15)' };
  return { score, label: 'Strong', color: '#059669', bg: 'rgba(5,150,105,0.15)' };
}

const PASSWORD_RULES = [
  { test: (p: string) => p.length >= 8, label: 'At least 8 characters' },
  { test: (p: string) => /[A-Z]/.test(p), label: 'One uppercase letter' },
  { test: (p: string) => /[a-z]/.test(p), label: 'One lowercase letter' },
  { test: (p: string) => /[0-9]/.test(p), label: 'One number' },
  { test: (p: string) => /[^A-Za-z0-9]/.test(p), label: 'One special character' },
];

export default function ChangePasswordModal({
  open,
  onClose,
  forced = false,
}: ChangePasswordModalProps) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [focusedField, setFocusedField] = useState<string | null>(null);

  if (!open) return null;

  const strength = getPasswordStrength(newPassword);
  const passwordsMatch = newPassword === confirmPassword && confirmPassword.length > 0;
  const allRulesPass = PASSWORD_RULES.every((rule) => rule.test(newPassword));
  const canSubmit =
    currentPassword.length > 0 &&
    newPassword.length > 0 &&
    confirmPassword.length > 0 &&
    passwordsMatch &&
    allRulesPass &&
    !loading;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;

    setLoading(true);
    setError('');

    try {
      await api.patch('/auth/change-password', {
        currentPassword,
        newPassword,
        confirmPassword,
      });

      setSuccess(true);

      // After password change, tokens are revoked on backend.
      // Log out after a short delay so user sees the success message.
      setTimeout(() => {
        logout();
      }, 2000);
    } catch (err: any) {
      const message =
        err?.response?.data?.message ||
        err?.message ||
        'Failed to change password. Please try again.';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    if (forced || loading) return; // Can't close forced modal
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setError('');
    setSuccess(false);
    onClose();
  };

  const inputWrapperStyle = (field: string): React.CSSProperties => ({
    position: 'relative',
    borderRadius: '8px',
    border: `1px solid ${focusedField === field ? 'rgba(59,130,246,0.45)' : 'rgba(255,255,255,0.08)'}`,
    backgroundColor: focusedField === field ? 'rgba(59,130,246,0.05)' : 'rgba(255,255,255,0.03)',
    transition: 'all 0.2s ease',
    boxShadow: focusedField === field ? '0 0 0 2px rgba(59,130,246,0.08)' : 'none',
  });

  const inputStyle: React.CSSProperties = {
    width: '100%',
    borderRadius: '8px',
    border: 'none',
    backgroundColor: 'transparent',
    padding: '11px 42px 11px 40px',
    fontSize: '13px',
    fontWeight: '500',
    color: '#f1f5f9',
    outline: 'none',
    boxSizing: 'border-box',
  };

  const labelStyle = (field: string): React.CSSProperties => ({
    display: 'block',
    fontSize: '11px',
    fontWeight: '700',
    color: focusedField === field ? '#93c5fd' : '#94a3b8',
    textTransform: 'uppercase',
    letterSpacing: '0.06em',
    marginBottom: '6px',
    transition: 'color 0.2s ease',
  });

  const toggleBtnStyle: React.CSSProperties = {
    position: 'absolute',
    right: '10px',
    top: '50%',
    transform: 'translateY(-50%)',
    backgroundColor: 'transparent',
    border: 'none',
    cursor: 'pointer',
    padding: '4px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: '4px',
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(0,0,0,0.6)',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 2000,
        padding: '20px',
      }}
      onClick={forced ? undefined : handleClose}
    >
      <div
        style={{
          width: '420px',
          maxWidth: '100%',
          maxHeight: '90vh',
          overflowY: 'auto',
          backgroundColor: '#0d1424',
          border: '1px solid rgba(255,255,255,0.08)',
          borderRadius: '16px',
          boxShadow: '0 24px 48px rgba(0,0,0,0.4)',
          animation: 'modalEntrance 0.25s ease-out',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '20px 24px',
            borderBottom: '1px solid rgba(255,255,255,0.06)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div
              style={{
                width: '40px',
                height: '40px',
                borderRadius: '10px',
                backgroundColor: 'rgba(29,78,216,0.12)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <KeyRound size={18} style={{ color: '#93c5fd' }} />
            </div>
            <div>
              <h3
                style={{
                  margin: 0,
                  fontSize: '16px',
                  fontWeight: '800',
                  color: '#f1f5f9',
                }}
              >
                {forced ? 'Password Change Required' : 'Change Password'}
              </h3>
              <p style={{ margin: '2px 0 0 0', fontSize: '11px', color: '#475569' }}>
                {forced
                  ? 'You must set a new password before continuing'
                  : 'Update your account password'}
              </p>
            </div>
          </div>

          {!forced && (
            <button
              type="button"
              onClick={handleClose}
              disabled={loading}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '30px',
                height: '30px',
                borderRadius: '8px',
                border: '1px solid rgba(255,255,255,0.08)',
                backgroundColor: 'transparent',
                cursor: loading ? 'not-allowed' : 'pointer',
                opacity: loading ? 0.5 : 1,
              }}
            >
              <X size={14} style={{ color: '#64748b' }} />
            </button>
          )}
        </div>

        {/* Success State */}
        {success ? (
          <div style={{ padding: '40px 24px', textAlign: 'center' }}>
            <div
              style={{
                width: '56px',
                height: '56px',
                borderRadius: '50%',
                backgroundColor: 'rgba(5,150,105,0.12)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 16px',
              }}
            >
              <CheckCircle size={28} style={{ color: '#34d399' }} />
            </div>
            <h4 style={{ margin: '0 0 6px 0', fontSize: '16px', fontWeight: '700', color: '#f1f5f9' }}>
              Password Changed Successfully
            </h4>
            <p style={{ margin: 0, fontSize: '12px', color: '#64748b' }}>
              You will be redirected to sign in with your new password...
            </p>
            <div
              style={{
                marginTop: '16px',
                width: '24px',
                height: '24px',
                border: '2px solid rgba(255,255,255,0.1)',
                borderTopColor: '#34d399',
                borderRadius: '50%',
                animation: 'spin 0.7s linear infinite',
                margin: '16px auto 0',
              }}
            />
          </div>
        ) : (
          /* Form */
          <form onSubmit={handleSubmit} style={{ padding: '24px' }}>
            {/* Forced change info */}
            {forced && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '10px',
                  padding: '12px 14px',
                  borderRadius: '8px',
                  backgroundColor: 'rgba(245,158,11,0.08)',
                  border: '1px solid rgba(245,158,11,0.2)',
                  marginBottom: '20px',
                }}
              >
                <Info size={14} style={{ color: '#fbbf24', flexShrink: 0, marginTop: '1px' }} />
                <p style={{ margin: 0, fontSize: '11px', color: '#fcd34d', lineHeight: 1.5 }}>
                  Your administrator requires you to change your password on first login for security purposes.
                </p>
              </div>
            )}

            {/* Current Password */}
            <div style={{ marginBottom: '16px' }}>
              <label style={labelStyle('current')}>Current Password</label>
              <div style={inputWrapperStyle('current')}>
                <Lock
                  size={14}
                  style={{
                    position: 'absolute',
                    left: '12px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    color: focusedField === 'current' ? '#60a5fa' : '#475569',
                    transition: 'color 0.2s ease',
                  }}
                />
                <input
                  type={showCurrent ? 'text' : 'password'}
                  value={currentPassword}
                  onChange={(e) => {
                    setCurrentPassword(e.target.value);
                    if (error) setError('');
                  }}
                  onFocus={() => setFocusedField('current')}
                  onBlur={() => setFocusedField(null)}
                  placeholder="Enter current password"
                  autoComplete="current-password"
                  disabled={loading}
                  style={inputStyle}
                />
                <button
                  type="button"
                  onClick={() => setShowCurrent(!showCurrent)}
                  tabIndex={-1}
                  style={toggleBtnStyle}
                >
                  {showCurrent ? <EyeOff size={14} color="#475569" /> : <Eye size={14} color="#475569" />}
                </button>
              </div>
            </div>

            {/* New Password */}
            <div style={{ marginBottom: '8px' }}>
              <label style={labelStyle('new')}>New Password</label>
              <div style={inputWrapperStyle('new')}>
                <KeyRound
                  size={14}
                  style={{
                    position: 'absolute',
                    left: '12px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    color: focusedField === 'new' ? '#60a5fa' : '#475569',
                    transition: 'color 0.2s ease',
                  }}
                />
                <input
                  type={showNew ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => {
                    setNewPassword(e.target.value);
                    if (error) setError('');
                  }}
                  onFocus={() => setFocusedField('new')}
                  onBlur={() => setFocusedField(null)}
                  placeholder="Enter new password"
                  autoComplete="new-password"
                  disabled={loading}
                  style={inputStyle}
                />
                <button
                  type="button"
                  onClick={() => setShowNew(!showNew)}
                  tabIndex={-1}
                  style={toggleBtnStyle}
                >
                  {showNew ? <EyeOff size={14} color="#475569" /> : <Eye size={14} color="#475569" />}
                </button>
              </div>
            </div>

            {/* Password Strength */}
            {newPassword.length > 0 && (
              <div style={{ marginBottom: '12px' }}>
                {/* Strength bar */}
                <div style={{ display: 'flex', gap: '3px', marginBottom: '8px' }}>
                  {[1, 2, 3, 4, 5, 6].map((i) => (
                    <div
                      key={i}
                      style={{
                        flex: 1,
                        height: '3px',
                        borderRadius: '2px',
                        backgroundColor: i <= strength.score ? strength.color : 'rgba(255,255,255,0.06)',
                        transition: 'background-color 0.2s ease',
                      }}
                    />
                  ))}
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <span style={{ fontSize: '10px', fontWeight: '700', color: strength.color }}>
                    {strength.label}
                  </span>
                </div>

                {/* Rules checklist */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  {PASSWORD_RULES.map((rule, idx) => {
                    const passes = rule.test(newPassword);
                    return (
                      <div
                        key={idx}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                          fontSize: '10px',
                          color: passes ? '#34d399' : '#475569',
                          fontWeight: '500',
                          transition: 'color 0.2s ease',
                        }}
                      >
                        {passes ? (
                          <CheckCircle size={10} style={{ color: '#34d399' }} />
                        ) : (
                          <div
                            style={{
                              width: '10px',
                              height: '10px',
                              borderRadius: '50%',
                              border: '1px solid #334155',
                            }}
                          />
                        )}
                        {rule.label}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Confirm Password */}
            <div style={{ marginBottom: '20px' }}>
              <label style={labelStyle('confirm')}>Confirm New Password</label>
              <div style={inputWrapperStyle('confirm')}>
                <Shield
                  size={14}
                  style={{
                    position: 'absolute',
                    left: '12px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    color: focusedField === 'confirm' ? '#60a5fa' : '#475569',
                    transition: 'color 0.2s ease',
                  }}
                />
                <input
                  type={showConfirm ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    if (error) setError('');
                  }}
                  onFocus={() => setFocusedField('confirm')}
                  onBlur={() => setFocusedField(null)}
                  placeholder="Re-enter new password"
                  autoComplete="new-password"
                  disabled={loading}
                  style={inputStyle}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm(!showConfirm)}
                  tabIndex={-1}
                  style={toggleBtnStyle}
                >
                  {showConfirm ? <EyeOff size={14} color="#475569" /> : <Eye size={14} color="#475569" />}
                </button>
              </div>

              {/* Match indicator */}
              {confirmPassword.length > 0 && (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '5px',
                    marginTop: '6px',
                    fontSize: '10px',
                    fontWeight: '600',
                    color: passwordsMatch ? '#34d399' : '#f87171',
                  }}
                >
                  {passwordsMatch ? (
                    <>
                      <CheckCircle size={10} /> Passwords match
                    </>
                  ) : (
                    <>
                      <AlertCircle size={10} /> Passwords do not match
                    </>
                  )}
                </div>
              )}
            </div>

            {/* Error */}
            {error && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '10px',
                  borderRadius: '8px',
                  border: '1px solid rgba(239,68,68,0.2)',
                  backgroundColor: 'rgba(239,68,68,0.08)',
                  padding: '10px 14px',
                  marginBottom: '16px',
                  animation: 'errorSlideIn 0.25s ease-out',
                }}
              >
                <AlertCircle size={14} color="#f87171" style={{ flexShrink: 0, marginTop: '1px' }} />
                <p style={{ margin: 0, fontSize: '12px', color: '#fca5a5', fontWeight: '600', lineHeight: 1.5 }}>
                  {error}
                </p>
              </div>
            )}

            {/* Buttons */}
            <div style={{ display: 'flex', gap: '10px' }}>
              {!forced && (
                <button
                  type="button"
                  onClick={handleClose}
                  disabled={loading}
                  style={{
                    flex: 1,
                    padding: '11px',
                    borderRadius: '8px',
                    backgroundColor: 'transparent',
                    color: '#94a3b8',
                    fontSize: '13px',
                    fontWeight: '700',
                    border: '1px solid rgba(255,255,255,0.08)',
                    cursor: loading ? 'not-allowed' : 'pointer',
                    opacity: loading ? 0.5 : 1,
                  }}
                >
                  Cancel
                </button>
              )}
              <button
                type="submit"
                disabled={!canSubmit}
                style={{
                  flex: forced ? 1 : 1.5,
                  padding: '11px',
                  borderRadius: '8px',
                  backgroundColor: canSubmit ? '#1d4ed8' : '#334155',
                  color: '#ffffff',
                  fontSize: '13px',
                  fontWeight: '700',
                  border: 'none',
                  cursor: canSubmit ? 'pointer' : 'not-allowed',
                  opacity: canSubmit ? 1 : 0.45,
                  boxShadow: canSubmit ? '0 4px 14px rgba(29,78,216,0.3)' : 'none',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  transition: 'all 0.2s ease',
                }}
              >
                {loading ? (
                  <>
                    <Loader2 size={14} style={{ animation: 'spin 0.7s linear infinite' }} />
                    Changing...
                  </>
                ) : (
                  <>
                    <KeyRound size={14} />
                    Change Password
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes modalEntrance {
          from { opacity: 0; transform: translateY(12px) scale(0.97); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes errorSlideIn {
          from { opacity: 0; transform: translateY(-6px); }
          to { opacity: 1; transform: translateY(0); }
        }
        input::placeholder { color: #475569; }
      `}</style>
    </div>
  );
}