'use client';

import dynamic from 'next/dynamic';
import { useState } from 'react';
import axios from 'axios';
import { api, setTokens, setUser } from '@/lib/api';
import { setUserCache } from '@/lib/auth';
import {
  LogIn,
  User,
  Lock,
  AlertCircle,
  ScanFace,
  Eye,
  EyeOff,
  Check,
  Shield,
} from 'lucide-react';

interface LoginApiResponse {
  success?: boolean;
  message?: string;
  data?: {
    accessToken: string;
    refreshToken: string;
    sessionId: string;
    expiresIn: number;
    mustChangePassword: boolean;
    user: {
      id: string;
      username: string;
      role: string;
      roleName: string;
      permissions: string[];
    };
  };
  accessToken?: string;
  refreshToken?: string;
  sessionId?: string;
  expiresIn?: number;
  mustChangePassword?: boolean;
  user?: {
    id: string;
    username: string;
    role: string;
    roleName: string;
    permissions: string[];
  };
  timestamp?: string;
}

function LoginPage() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [focusedField, setFocusedField] = useState<string | null>(null);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();

    if (loading) return;

    try {
      setLoading(true);
      setError('');

      const response = await api.post<LoginApiResponse>('/auth/login', {
        username: username.trim(),
        password,
        rememberMe,
      });

      const responseData = response.data;
      const loginData = responseData.data ?? responseData;

      const accessToken = loginData.accessToken;
      const refreshToken = loginData.refreshToken;
      const sessionId = loginData.sessionId;
      const mustChangePassword = loginData.mustChangePassword;
      const userInfo = loginData.user;

      if (!accessToken || !refreshToken || !userInfo) {
        setError('Unexpected response from server. Please try again.');
        return;
      }

      setTokens(accessToken, refreshToken, rememberMe, sessionId);

      const userData = {
        id: userInfo.id,
        username: userInfo.username,
        role: userInfo.role,
        roleCode: userInfo.role,
        roleName: userInfo.roleName,
        permissions: userInfo.permissions,
      };

      setUser(userData);
      setUserCache(userData);

      if (mustChangePassword) {
        window.location.replace('/change-password');
        return;
      }

      window.location.replace('/dashboard');
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        const responseData = err.response?.data as
          | { message?: string | string[] }
          | undefined;

        const message = responseData?.message;

        if (Array.isArray(message)) {
          setError(message.join('. '));
        } else {
          setError(message || 'Login failed. Please check your credentials.');
        }
      } else {
        console.error('Login error:', err);
        setError('An unexpected error occurred. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  }

  const formEmpty = username.trim().length === 0 || password.length === 0;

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
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage:
            'radial-gradient(circle at 1px 1px, rgba(255,255,255,0.02) 1px, transparent 0)',
          backgroundSize: '28px 28px',
        }}
      />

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

      <div
        style={{
          position: 'relative',
          zIndex: 1,
          textAlign: 'center',
          marginBottom: '32px',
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
          <ScanFace size={22} color="#ffffff" strokeWidth={2} />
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
          MCE Service Management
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

      <div
        style={{
          position: 'relative',
          zIndex: 1,
          width: '100%',
          maxWidth: '380px',
          backgroundColor: 'rgba(255, 255, 255, 0.035)',
          border: '1px solid rgba(255, 255, 255, 0.07)',
          borderRadius: '16px',
          padding: '32px 28px',
          boxShadow: '0 12px 32px rgba(0, 0, 0, 0.15)',
          backdropFilter: 'blur(10px)',
          animation: 'formEntrance 0.5s ease-out',
        }}
      >
        <div style={{ marginBottom: '24px' }}>
          <h2
            style={{
              fontSize: '20px',
              fontWeight: '800',
              color: '#f1f5f9',
              margin: '0 0 4px 0',
              letterSpacing: '-0.015em',
            }}
          >
            Welcome back
          </h2>
          <p
            style={{
              fontSize: '13px',
              color: '#64748b',
              margin: 0,
              fontWeight: '500',
            }}
          >
            Sign in to your account to continue
          </p>
        </div>

        <form onSubmit={handleLogin}>
          {/* Username */}
          <div style={{ marginBottom: '16px' }}>
            <label
              style={{
                display: 'block',
                fontSize: '11px',
                fontWeight: '700',
                color: focusedField === 'username' ? '#93c5fd' : '#94a3b8',
                textTransform: 'uppercase',
                letterSpacing: '0.06em',
                marginBottom: '6px',
                transition: 'color 0.2s ease',
              }}
            >
              Username
            </label>
            <div
              style={{
                position: 'relative',
                borderRadius: '8px',
                border: `1px solid ${
                  focusedField === 'username'
                    ? 'rgba(59, 130, 246, 0.45)'
                    : 'rgba(255, 255, 255, 0.08)'
                }`,
                backgroundColor:
                  focusedField === 'username'
                    ? 'rgba(59, 130, 246, 0.05)'
                    : 'rgba(255, 255, 255, 0.03)',
                transition: 'all 0.2s ease',
                boxShadow:
                  focusedField === 'username'
                    ? '0 0 0 2px rgba(59, 130, 246, 0.08)'
                    : 'none',
              }}
            >
              <User
                size={15}
                style={{
                  position: 'absolute',
                  left: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: focusedField === 'username' ? '#60a5fa' : '#475569',
                  transition: 'color 0.2s ease',
                }}
              />
              <input
                type="text"
                placeholder="Enter your username"
                value={username}
                onChange={(e) => {
                  setUsername(e.target.value);
                  if (error) setError('');
                }}
                onFocus={() => setFocusedField('username')}
                onBlur={() => setFocusedField(null)}
                autoComplete="username"
                disabled={loading}
                style={{
                  width: '100%',
                  borderRadius: '8px',
                  border: 'none',
                  backgroundColor: 'transparent',
                  padding: '12px 14px 12px 40px',
                  fontSize: '13px',
                  fontWeight: '500',
                  color: '#f1f5f9',
                  outline: 'none',
                  boxSizing: 'border-box',
                }}
              />
            </div>
          </div>

          {/* Password */}
          <div style={{ marginBottom: '16px' }}>
            <label
              style={{
                display: 'block',
                fontSize: '11px',
                fontWeight: '700',
                color: focusedField === 'password' ? '#93c5fd' : '#94a3b8',
                textTransform: 'uppercase',
                letterSpacing: '0.06em',
                marginBottom: '6px',
                transition: 'color 0.2s ease',
              }}
            >
              Password
            </label>
            <div
              style={{
                position: 'relative',
                borderRadius: '8px',
                border: `1px solid ${
                  focusedField === 'password'
                    ? 'rgba(59, 130, 246, 0.45)'
                    : 'rgba(255, 255, 255, 0.08)'
                }`,
                backgroundColor:
                  focusedField === 'password'
                    ? 'rgba(59, 130, 246, 0.05)'
                    : 'rgba(255, 255, 255, 0.03)',
                transition: 'all 0.2s ease',
                boxShadow:
                  focusedField === 'password'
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
                  color: focusedField === 'password' ? '#60a5fa' : '#475569',
                  transition: 'color 0.2s ease',
                }}
              />
              <input
                type={showPassword ? 'text' : 'password'}
                placeholder="Enter your password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (error) setError('');
                }}
                onFocus={() => setFocusedField('password')}
                onBlur={() => setFocusedField(null)}
                autoComplete="current-password"
                disabled={loading}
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
                onClick={() => setShowPassword(!showPassword)}
                tabIndex={-1}
                disabled={loading}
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
                  e.currentTarget.style.backgroundColor =
                    'rgba(255,255,255,0.06)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = 'transparent';
                }}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? (
                  <EyeOff size={15} color="#64748b" />
                ) : (
                  <Eye size={15} color="#64748b" />
                )}
              </button>
            </div>
          </div>

          {/* Remember Me Checkbox */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '20px',
            }}
          >
            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                cursor: loading ? 'not-allowed' : 'pointer',
                userSelect: 'none',
              }}
            >
              <div
                onClick={() => !loading && setRememberMe(!rememberMe)}
                style={{
                  width: '18px',
                  height: '18px',
                  borderRadius: '4px',
                  border: `1.5px solid ${
                    rememberMe
                      ? '#3b82f6'
                      : 'rgba(255, 255, 255, 0.15)'
                  }`,
                  backgroundColor: rememberMe
                    ? '#3b82f6'
                    : 'rgba(255, 255, 255, 0.03)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transition: 'all 0.15s ease',
                  cursor: loading ? 'not-allowed' : 'pointer',
                }}
              >
                {rememberMe && <Check size={12} color="#ffffff" strokeWidth={3} />}
              </div>
              <span
                style={{
                  fontSize: '12px',
                  color: '#94a3b8',
                  fontWeight: '500',
                }}
              >
                Remember me for 30 days
              </span>
            </label>

            <p
              style={{
                margin: 0,
                fontSize: '10px',
                color: '#475569',
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
              }}
            >
              <kbd
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '0px 5px',
                  borderRadius: '3px',
                  backgroundColor: 'rgba(255,255,255,0.05)',
                  border: '1px solid rgba(255,255,255,0.08)',
                  fontSize: '9px',
                  fontWeight: '600',
                  color: '#64748b',
                  fontFamily: 'inherit',
                  lineHeight: '16px',
                }}
              >
                Enter ↵
              </kbd>
            </p>
          </div>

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

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading || formEmpty}
            aria-disabled={loading || formEmpty}
            style={{
              width: '100%',
              borderRadius: '8px',
              backgroundColor: loading || formEmpty ? '#334155' : '#1d4ed8',
              padding: '12px',
              fontSize: '13px',
              fontWeight: '700',
              color: '#ffffff',
              border: 'none',
              cursor: loading || formEmpty ? 'not-allowed' : 'pointer',
              boxShadow:
                loading || formEmpty
                  ? 'none'
                  : '0 4px 14px rgba(29, 78, 216, 0.3)',
              transition: 'all 0.2s ease',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              opacity: loading || formEmpty ? 0.45 : 1,
              letterSpacing: '0.01em',
            }}
            onMouseEnter={(e) => {
              if (!loading && !formEmpty) {
                e.currentTarget.style.backgroundColor = '#2563eb';
                e.currentTarget.style.boxShadow =
                  '0 6px 18px rgba(37, 99, 235, 0.4)';
                e.currentTarget.style.transform = 'translateY(-1px)';
              }
            }}
            onMouseLeave={(e) => {
              if (!loading && !formEmpty) {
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
                Signing In...
              </>
            ) : (
              <>
                <LogIn size={16} />
                Sign In
              </>
            )}
          </button>
        </form>

        {/* Footer inside card */}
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

      {/* Feature pills */}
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
          'Employee Management',
          'Document Generation',
          'Audit & Security',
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

      {/* Copyright */}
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
        © {new Date().getFullYear()} HCO Service Management. All rights reserved.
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

export default dynamic(() => Promise.resolve(LoginPage), {
  ssr: false,
});