'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Cookies from 'js-cookie';
import {
  Lock,
  Eye,
  EyeOff,
  AlertCircle,
  CheckCircle,
  Shield,
  KeyRound,
  Check,
  ArrowRight,
  Info,
} from 'lucide-react';

export default function ChangePasswordPage() {
  const router = useRouter();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [focusedField, setFocusedField] = useState<string | null>(null);

  // Auth guard
  useEffect(() => {
    const token = Cookies.get('accessToken');
    if (!token) {
      router.replace('/');
    }
  }, [router]);

  // Password strength checks
  const passwordChecks = [
    { label: 'At least 8 characters', met: newPassword.length >= 8 },
    { label: 'One uppercase letter', met: /[A-Z]/.test(newPassword) },
    { label: 'One lowercase letter', met: /[a-z]/.test(newPassword) },
    { label: 'One number', met: /[0-9]/.test(newPassword) },
    { label: 'One special character', met: /[^A-Za-z0-9]/.test(newPassword) },
  ];

  const allChecksMet = passwordChecks.every((c) => c.met);
  const passwordsMatch = newPassword === confirmPassword && confirmPassword.length > 0;
  const formEmpty = !currentPassword || !newPassword || !confirmPassword;
  const formValid = !formEmpty && allChecksMet && passwordsMatch && currentPassword !== newPassword;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!currentPassword || !newPassword || !confirmPassword) {
      setError('All fields are required');
      return;
    }

    if (currentPassword === newPassword) {
      setError('New password must be different from current password');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (!allChecksMet) {
      setError('Password does not meet all requirements');
      return;
    }

    try {
      setLoading(true);

      const token = Cookies.get('accessToken');

      if (!token) {
        router.push('/');
        return;
      }

      const response = await fetch(
        'http://localhost:3001/auth/change-password',
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            currentPassword,
            newPassword,
            confirmPassword,
          }),
        },
      );

      const data = await response.json();

      if (!response.ok) {
        setError(data.message ?? 'Failed to update password');
        return;
      }

      setSuccess('Password updated successfully! Redirecting...');

      setTimeout(() => router.push('/dashboard'), 2000);
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  const renderPasswordInput = (
    id: string,
    label: string,
    value: string,
    onChange: (val: string) => void,
    show: boolean,
    toggleShow: () => void,
    placeholder: string,
  ) => (
    <div style={{ marginBottom: '16px' }}>
      <label
        style={{
          display: 'block',
          fontSize: '11px',
          fontWeight: '700',
          color: focusedField === id ? '#93c5fd' : '#94a3b8',
          textTransform: 'uppercase',
          letterSpacing: '0.06em',
          marginBottom: '6px',
          transition: 'color 0.2s ease',
        }}
      >
        {label}
      </label>
      <div
        style={{
          position: 'relative',
          borderRadius: '8px',
          border: `1px solid ${focusedField === id ? 'rgba(59, 130, 246, 0.45)' : 'rgba(255, 255, 255, 0.08)'}`,
          backgroundColor:
            focusedField === id
              ? 'rgba(59, 130, 246, 0.05)'
              : 'rgba(255, 255, 255, 0.03)',
          transition: 'all 0.2s ease',
          boxShadow:
            focusedField === id
              ? '0 0 0 2px rgba(59, 130, 246, 0.08)'
              : 'none',
        }}
      >
        <Lock
          size={15}
          style={{
            position: 'absolute',
            left: '12px',
            top: '50%',
            transform: 'translateY(-50%)',
            color: focusedField === id ? '#60a5fa' : '#475569',
            transition: 'color 0.2s ease',
          }}
        />
        <input
          type={show ? 'text' : 'password'}
          placeholder={placeholder}
          value={value}
          onChange={(e) => {
            onChange(e.target.value);
            if (error) setError('');
          }}
          onFocus={() => setFocusedField(id)}
          onBlur={() => setFocusedField(null)}
          autoComplete={id === 'current' ? 'current-password' : 'new-password'}
          style={{
            width: '100%',
            borderRadius: '8px',
            border: 'none',
            backgroundColor: 'transparent',
            padding: '12px 42px 12px 40px',
            fontSize: '13px',
            fontWeight: '500',
            color: '#f1f5f9',
            outline: 'none',
            boxSizing: 'border-box',
          }}
        />
        <button
          type="button"
          onClick={toggleShow}
          tabIndex={-1}
          style={{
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
            transition: 'background-color 0.15s ease',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.06)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.backgroundColor = 'transparent';
          }}
          aria-label={show ? 'Hide password' : 'Show password'}
        >
          {show ? (
            <EyeOff size={15} color="#64748b" />
          ) : (
            <Eye size={15} color="#64748b" />
          )}
        </button>
      </div>
    </div>
  );

  return (
    <main
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '100vh',
        background:
          'linear-gradient(160deg, #0a0f1a 0%, #0f172a 40%, #162034 70%, #1a2740 100%)',
        padding: '24px',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* Dot grid pattern */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: `radial-gradient(circle at 1px 1px, rgba(255,255,255,0.02) 1px, transparent 0)`,
          backgroundSize: '28px 28px',
        }}
      />

      {/* Top accent line */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: '3px',
          background: 'linear-gradient(90deg, #1d4ed8, #0891b2)',
        }}
      />

      {/* Ambient glow — top left */}
      <div
        style={{
          position: 'absolute',
          top: '-5%',
          left: '-5%',
          width: '350px',
          height: '350px',
          borderRadius: '50%',
          backgroundColor: 'rgba(29, 78, 216, 0.05)',
          filter: 'blur(80px)',
        }}
      />

      {/* Ambient glow — bottom right */}
      <div
        style={{
          position: 'absolute',
          bottom: '-8%',
          right: '-5%',
          width: '300px',
          height: '300px',
          borderRadius: '50%',
          backgroundColor: 'rgba(8, 145, 178, 0.04)',
          filter: 'blur(70px)',
        }}
      />

      {/* ===== Branding above card ===== */}
      <div
        style={{
          position: 'relative',
          zIndex: 1,
          textAlign: 'center',
          marginBottom: '28px',
          animation: 'brandEntrance 0.5s ease-out',
        }}
      >
        <div
          style={{
            width: '52px',
            height: '52px',
            borderRadius: '14px',
            backgroundColor: '#1d4ed8',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 20px',
            boxShadow: '0 6px 18px rgba(29, 78, 216, 0.25)',
          }}
        >
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#ffffff"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M12 10a2 2 0 0 0-2 2c0 1.02-.1 2.51-.26 4" />
            <path d="M14 13.12c0 2.38 0 6.38-1 8.88" />
            <path d="M17.29 21.02c.12-.6.43-2.3.5-3.02" />
            <path d="M2 12a10 10 0 0 1 18-6" />
            <path d="M2 16h.01" />
            <path d="M21.8 16c.2-2 .131-5.354 0-6" />
            <path d="M5 19.5C5.5 18 6 15 6 12a6 6 0 0 1 .34-2" />
            <path d="M8.65 22c.21-.66.45-1.32.57-2" />
            <path d="M9 6.8a6 6 0 0 1 9 5.2v2" />
          </svg>
        </div>

        <h1
          style={{
            fontSize: '22px',
            fontWeight: '800',
            color: '#f1f5f9',
            letterSpacing: '-0.02em',
            margin: '0 0 6px 0',
            lineHeight: 1.3,
          }}
        >
          HCO Service Management
        </h1>
        <p
          style={{
            fontSize: '13px',
            color: '#475569',
            margin: 0,
            fontWeight: '500',
          }}
        >
          Human Capital & Operations Platform
        </p>
      </div>

      {/* ===== Change Password Card ===== */}
      <div
        style={{
          position: 'relative',
          zIndex: 1,
          width: '100%',
          maxWidth: '400px',
          backgroundColor: 'rgba(255, 255, 255, 0.035)',
          border: '1px solid rgba(255, 255, 255, 0.07)',
          borderRadius: '16px',
          padding: '32px 28px',
          boxShadow: '0 12px 32px rgba(0, 0, 0, 0.15)',
          backdropFilter: 'blur(10px)',
          animation: 'formEntrance 0.5s ease-out',
        }}
      >
        {/* Header */}
        <div style={{ marginBottom: '24px' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              marginBottom: '6px',
            }}
          >
            <KeyRound size={20} color="#60a5fa" />
            <h2
              style={{
                fontSize: '20px',
                fontWeight: '800',
                color: '#f1f5f9',
                margin: 0,
                letterSpacing: '-0.015em',
              }}
            >
              Change Password
            </h2>
          </div>
          <p
            style={{
              fontSize: '13px',
              color: '#64748b',
              margin: 0,
              fontWeight: '500',
            }}
          >
            Update your password to keep your account secure
          </p>
        </div>

        {/* Info banner for must-change */}
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: '10px',
            borderRadius: '8px',
            border: '1px solid rgba(59, 130, 246, 0.15)',
            backgroundColor: 'rgba(59, 130, 246, 0.06)',
            padding: '10px 14px',
            marginBottom: '20px',
          }}
        >
          <Info
            size={14}
            color="#60a5fa"
            style={{ flexShrink: 0, marginTop: '2px' }}
          />
          <p
            style={{
              margin: 0,
              fontSize: '12px',
              color: '#93c5fd',
              fontWeight: '500',
              lineHeight: 1.5,
            }}
          >
            Your password must meet all requirements listed below.
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit}>
          {renderPasswordInput(
            'current',
            'Current Password',
            currentPassword,
            setCurrentPassword,
            showCurrent,
            () => setShowCurrent(!showCurrent),
            'Enter your current password',
          )}

          {renderPasswordInput(
            'new',
            'New Password',
            newPassword,
            setNewPassword,
            showNew,
            () => setShowNew(!showNew),
            'Enter your new password',
          )}

          {renderPasswordInput(
            'confirm',
            'Confirm New Password',
            confirmPassword,
            setConfirmPassword,
            showConfirm,
            () => setShowConfirm(!showConfirm),
            'Re-enter your new password',
          )}

          {/* Password match indicator */}
          {confirmPassword.length > 0 && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                marginTop: '-8px',
                marginBottom: '12px',
              }}
            >
              {passwordsMatch ? (
                <>
                  <CheckCircle size={12} color="#22c55e" />
                  <span
                    style={{
                      fontSize: '11px',
                      fontWeight: '600',
                      color: '#4ade80',
                    }}
                  >
                    Passwords match
                  </span>
                </>
              ) : (
                <>
                  <AlertCircle size={12} color="#f87171" />
                  <span
                    style={{
                      fontSize: '11px',
                      fontWeight: '600',
                      color: '#fca5a5',
                    }}
                  >
                    Passwords do not match
                  </span>
                </>
              )}
            </div>
          )}

          {/* Same password warning */}
          {currentPassword &&
            newPassword &&
            currentPassword === newPassword && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  marginBottom: '12px',
                }}
              >
                <AlertCircle size={12} color="#fbbf24" />
                <span
                  style={{
                    fontSize: '11px',
                    fontWeight: '600',
                    color: '#fcd34d',
                  }}
                >
                  New password must be different from current password
                </span>
              </div>
            )}

          {/* Password requirements */}
          {newPassword.length > 0 && (
            <div
              style={{
                borderRadius: '8px',
                border: '1px solid rgba(255, 255, 255, 0.06)',
                backgroundColor: 'rgba(255, 255, 255, 0.02)',
                padding: '12px 14px',
                marginBottom: '16px',
              }}
            >
              <p
                style={{
                  margin: '0 0 8px 0',
                  fontSize: '10px',
                  fontWeight: '700',
                  color: '#64748b',
                  textTransform: 'uppercase',
                  letterSpacing: '0.06em',
                }}
              >
                Password Requirements
              </p>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: '4px 12px',
                }}
              >
                {passwordChecks.map((check, idx) => (
                  <div
                    key={idx}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                    }}
                  >
                    <div
                      style={{
                        width: '14px',
                        height: '14px',
                        borderRadius: '4px',
                        backgroundColor: check.met
                          ? 'rgba(34, 197, 94, 0.15)'
                          : 'rgba(255, 255, 255, 0.04)',
                        border: `1px solid ${check.met ? 'rgba(34, 197, 94, 0.3)' : 'rgba(255, 255, 255, 0.08)'}`,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        transition: 'all 0.2s ease',
                        flexShrink: 0,
                      }}
                    >
                      {check.met && (
                        <Check size={8} color="#4ade80" strokeWidth={3} />
                      )}
                    </div>
                    <span
                      style={{
                        fontSize: '11px',
                        fontWeight: '500',
                        color: check.met ? '#4ade80' : '#64748b',
                        transition: 'color 0.2s ease',
                      }}
                    >
                      {check.label}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Error */}
          {error && (
            <div
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '10px',
                borderRadius: '8px',
                border: '1px solid rgba(239, 68, 68, 0.2)',
                backgroundColor: 'rgba(239, 68, 68, 0.08)',
                padding: '10px 14px',
                marginBottom: '16px',
                animation: 'errorSlideIn 0.25s ease-out',
              }}
            >
              <AlertCircle
                size={14}
                color="#f87171"
                style={{ flexShrink: 0, marginTop: '2px' }}
              />
              <p
                style={{
                  margin: 0,
                  fontSize: '12px',
                  color: '#fca5a5',
                  fontWeight: '600',
                  lineHeight: 1.5,
                }}
              >
                {error}
              </p>
            </div>
          )}

          {/* Success */}
          {success && (
            <div
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '10px',
                borderRadius: '8px',
                border: '1px solid rgba(34, 197, 94, 0.2)',
                backgroundColor: 'rgba(34, 197, 94, 0.08)',
                padding: '10px 14px',
                marginBottom: '16px',
                animation: 'errorSlideIn 0.25s ease-out',
              }}
            >
              <CheckCircle
                size={14}
                color="#4ade80"
                style={{ flexShrink: 0, marginTop: '2px' }}
              />
              <p
                style={{
                  margin: 0,
                  fontSize: '12px',
                  color: '#86efac',
                  fontWeight: '600',
                  lineHeight: 1.5,
                }}
              >
                {success}
              </p>
            </div>
          )}

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading || !formValid || !!success || undefined}
            aria-disabled={loading || !formValid || !!success}
            style={{
              width: '100%',
              borderRadius: '8px',
              backgroundColor:
                loading || !formValid || success ? '#334155' : '#1d4ed8',
              padding: '12px',
              fontSize: '13px',
              fontWeight: '700',
              color: '#ffffff',
              border: 'none',
              cursor:
                loading || !formValid || success ? 'not-allowed' : 'pointer',
              boxShadow:
                loading || !formValid || success
                  ? 'none'
                  : '0 4px 14px rgba(29, 78, 216, 0.3)',
              transition: 'all 0.2s ease',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              opacity: loading || !formValid || success ? 0.45 : 1,
              letterSpacing: '0.01em',
            }}
            onMouseEnter={(e) => {
              if (!loading && formValid && !success) {
                e.currentTarget.style.backgroundColor = '#2563eb';
                e.currentTarget.style.boxShadow =
                  '0 6px 18px rgba(37, 99, 235, 0.4)';
                e.currentTarget.style.transform = 'translateY(-1px)';
              }
            }}
            onMouseLeave={(e) => {
              if (!loading && formValid && !success) {
                e.currentTarget.style.backgroundColor = '#1d4ed8';
                e.currentTarget.style.boxShadow =
                  '0 4px 14px rgba(29, 78, 216, 0.3)';
                e.currentTarget.style.transform = 'translateY(0)';
              }
            }}
          >
            {loading ? (
              <>
                <div
                  style={{
                    width: '16px',
                    height: '16px',
                    border: '2px solid rgba(255,255,255,0.25)',
                    borderTopColor: '#ffffff',
                    borderRadius: '50%',
                    animation: 'spin 0.7s linear infinite',
                  }}
                />
                Updating Password...
              </>
            ) : success ? (
              <>
                <CheckCircle size={16} />
                Password Updated
              </>
            ) : (
              <>
                <ArrowRight size={16} />
                Update Password
              </>
            )}
          </button>
        </form>

        {/* Footer */}
        <div
          style={{
            marginTop: '20px',
            paddingTop: '16px',
            borderTop: '1px solid rgba(255, 255, 255, 0.05)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '6px',
          }}
        >
          <Shield size={11} color="#334155" />
          <p
            style={{
              margin: 0,
              fontSize: '10px',
              color: '#334155',
              fontWeight: '500',
              letterSpacing: '0.02em',
            }}
          >
            Protected by enterprise-grade security
          </p>
        </div>
      </div>

      {/* ===== Feature pills below card ===== */}
      <div
        style={{
          position: 'relative',
          zIndex: 1,
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
          marginTop: '28px',
          flexWrap: 'wrap',
          justifyContent: 'center',
          animation: 'pillsEntrance 0.6s ease-out',
        }}
      >
        {[
          'Password History Protected',
          'Secure Hashing',
          'Session Management',
        ].map((text, idx) => (
          <div
            key={idx}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '5px',
              padding: '5px 12px',
              borderRadius: '6px',
              backgroundColor: 'rgba(255, 255, 255, 0.03)',
              border: '1px solid rgba(255, 255, 255, 0.06)',
            }}
          >
            <Check size={10} color="#3b82f6" strokeWidth={2.5} />
            <span
              style={{
                fontSize: '11px',
                fontWeight: '500',
                color: '#475569',
              }}
            >
              {text}
            </span>
          </div>
        ))}
      </div>

      {/* Bottom copyright */}
      <p
        style={{
          position: 'absolute',
          bottom: '20px',
          left: 0,
          right: 0,
          textAlign: 'center',
          margin: 0,
          fontSize: '10px',
          color: '#1e293b',
          fontWeight: '500',
          zIndex: 1,
        }}
      >
        © {new Date().getFullYear()} HCO Service Management. All rights
        reserved.
      </p>

      <style>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }

        @keyframes brandEntrance {
          from {
            opacity: 0;
            transform: translateY(-10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes formEntrance {
          from {
            opacity: 0;
            transform: translateY(12px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes pillsEntrance {
          from {
            opacity: 0;
            transform: translateY(8px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes errorSlideIn {
          from {
            opacity: 0;
            transform: translateY(-6px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        input::placeholder {
          color: #475569;
        }

        input:-webkit-autofill,
        input:-webkit-autofill:hover,
        input:-webkit-autofill:focus {
          -webkit-text-fill-color: #f1f5f9;
          -webkit-box-shadow: 0 0 0px 1000px rgba(15, 23, 42, 0.95) inset;
          transition: background-color 5000s ease-in-out 0s;
        }
      `}</style>
    </main>
  );
}