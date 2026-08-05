'use client';

import { useEffect, useState, useCallback } from 'react';
import {
  getUserSessions,
  revokeUserSession,
  revokeAllUserSessions,
} from '@/services/user.service';
import {
  X,
  Monitor,
  Smartphone,
  Tablet,
  Globe,
  Clock,
  Shield,
  Trash2,
  LogOut,
  Loader2,
  Wifi,
  AlertTriangle,
  CheckCircle,
  RefreshCw,
} from 'lucide-react';

interface Session {
  id: string;
  deviceInfo: string | null;
  ipAddress: string | null;
  createdAt: string;
  expiresAt: string;
  rememberMe: boolean;
}

interface SessionsResponse {
  userId: string;
  username: string;
  sessions: Session[];
  total: number;
}

interface ParsedDevice {
  browser: string;
  os: string;
  deviceType: string;
  icon: 'desktop' | 'mobile' | 'tablet' | 'unknown';
}

interface Props {
  open: boolean;
  onClose: () => void;
  userId: string;
  username: string;
}

function parseDeviceInfo(deviceInfo: string | null): ParsedDevice {
  if (!deviceInfo) {
    return {
      browser: 'Unknown Browser',
      os: 'Unknown OS',
      deviceType: 'Unknown',
      icon: 'unknown',
    };
  }

  const parts = deviceInfo.split(' | ');

  const deviceType = (parts[parts.length - 1] || 'Desktop').toLowerCase();
  let icon: ParsedDevice['icon'] = 'desktop';
  if (deviceType.includes('mobile')) icon = 'mobile';
  else if (deviceType.includes('tablet')) icon = 'tablet';

  return {
    browser: parts[0] || 'Unknown Browser',
    os: parts[1] || 'Unknown OS',
    deviceType: parts[parts.length - 1] || 'Desktop',
    icon,
  };
}

function formatRelativeTime(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString();
}

function formatExpiryDate(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = date.getTime() - now.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays <= 0) return 'Expiring soon';
  if (diffDays === 1) return 'Expires tomorrow';
  if (diffDays < 7) return `Expires in ${diffDays} days`;
  return `Expires ${date.toLocaleDateString()}`;
}

function DeviceIcon({ type, size = 18 }: { type: ParsedDevice['icon']; size?: number }) {
  const color = '#64748b';
  switch (type) {
    case 'mobile':
      return <Smartphone size={size} color={color} />;
    case 'tablet':
      return <Tablet size={size} color={color} />;
    case 'desktop':
    default:
      return <Monitor size={size} color={color} />;
  }
}

export default function SessionManagementModal({
  open,
  onClose,
  userId,
  username,
}: Props) {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [revokingSessionId, setRevokingSessionId] = useState<string | null>(null);
  const [isRevokingAll, setIsRevokingAll] = useState(false);
  const [showRevokeAllConfirm, setShowRevokeAllConfirm] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadSessions = useCallback(async () => {
    if (!userId) return;

    setIsLoading(true);
    setErrorMessage(null);

    try {
      const data: SessionsResponse = await getUserSessions(userId);
      setSessions(data.sessions || []);
    } catch (error) {
      console.error('Failed to load sessions:', error);
      setErrorMessage('Failed to load sessions. Please try again.');
      setSessions([]);
    } finally {
      setIsLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    if (open && userId) {
      loadSessions();
      setSuccessMessage(null);
      setErrorMessage(null);
      setShowRevokeAllConfirm(false);
    }
  }, [open, userId, loadSessions]);

  const handleRevokeSession = async (sessionId: string) => {
    setRevokingSessionId(sessionId);
    setSuccessMessage(null);
    setErrorMessage(null);

    try {
      await revokeUserSession(userId, sessionId);
      setSessions((prev) => prev.filter((s) => s.id !== sessionId));
      setSuccessMessage('Session revoked successfully');
    } catch (error: any) {
      console.error('Failed to revoke session:', error);
      setErrorMessage(
        error?.response?.data?.message || 'Failed to revoke session',
      );
    } finally {
      setRevokingSessionId(null);
    }
  };

  const handleRevokeAll = async () => {
    setIsRevokingAll(true);
    setSuccessMessage(null);
    setErrorMessage(null);

    try {
      const result = await revokeAllUserSessions(userId);
      setSessions([]);
      setShowRevokeAllConfirm(false);
      setSuccessMessage(result.message || 'All sessions revoked successfully');
    } catch (error: any) {
      console.error('Failed to revoke all sessions:', error);
      setErrorMessage(
        error?.response?.data?.message || 'Failed to revoke all sessions',
      );
    } finally {
      setIsRevokingAll(false);
    }
  };

  const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  if (!open) return null;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000,
      }}
      onClick={handleBackdropClick}
    >
      <div
        style={{
          backgroundColor: '#ffffff',
          borderRadius: '16px',
          width: '680px',
          maxWidth: '95%',
          maxHeight: '85vh',
          display: 'flex',
          flexDirection: 'column',
          boxShadow:
            '0 20px 60px rgba(0, 0, 0, 0.15), 0 0 0 1px rgba(0, 0, 0, 0.05)',
          overflow: 'hidden',
        }}
      >
        {/* Header */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '20px 24px',
            borderBottom: '1px solid #e2e8f0',
            backgroundColor: '#f8fafc',
          }}
        >
          <div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                marginBottom: '4px',
              }}
            >
              <div
                style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '10px',
                  backgroundColor: '#dbeafe',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Wifi size={18} color="#2563eb" />
              </div>
              <h3
                style={{
                  fontSize: '18px',
                  fontWeight: '800',
                  color: '#0f172a',
                  margin: 0,
                }}
              >
                Active Sessions
              </h3>
            </div>
            <p
              style={{
                fontSize: '13px',
                color: '#64748b',
                margin: '4px 0 0 46px',
                fontWeight: '500',
              }}
            >
              Managing sessions for{' '}
              <span style={{ fontWeight: '700', color: '#0f172a' }}>
                @{username}
              </span>
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {/* Refresh Button */}
            <button
              onClick={loadSessions}
              disabled={isLoading}
              title="Refresh sessions"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '36px',
                height: '36px',
                borderRadius: '8px',
                border: '1px solid #e2e8f0',
                backgroundColor: '#ffffff',
                cursor: isLoading ? 'not-allowed' : 'pointer',
                transition: 'all 0.15s ease',
                opacity: isLoading ? 0.5 : 1,
              }}
            >
              <RefreshCw
                size={16}
                color="#64748b"
                style={{
                  animation: isLoading ? 'spin 1s linear infinite' : 'none',
                }}
              />
            </button>

            {/* Close Button */}
            <button
              onClick={onClose}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '36px',
                height: '36px',
                borderRadius: '8px',
                border: '1px solid #e2e8f0',
                backgroundColor: '#ffffff',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
            >
              <X size={16} color="#64748b" />
            </button>
          </div>
        </div>

        {/* Summary Bar */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '12px 24px',
            borderBottom: '1px solid #e2e8f0',
            backgroundColor: '#ffffff',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <div
                style={{
                  width: '8px',
                  height: '8px',
                  borderRadius: '50%',
                  backgroundColor: sessions.length > 0 ? '#16a34a' : '#94a3b8',
                }}
              />
              <span
                style={{ fontSize: '13px', fontWeight: '600', color: '#475569' }}
              >
                {sessions.length} active session{sessions.length !== 1 ? 's' : ''}
              </span>
            </div>

            {sessions.some((s) => s.rememberMe) && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                <Shield size={12} color="#d97706" />
                <span
                  style={{
                    fontSize: '11px',
                    fontWeight: '600',
                    color: '#d97706',
                  }}
                >
                  {sessions.filter((s) => s.rememberMe).length} extended
                </span>
              </div>
            )}
          </div>

          {sessions.length > 0 && (
            <button
              onClick={() => setShowRevokeAllConfirm(true)}
              disabled={isRevokingAll}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '6px 14px',
                borderRadius: '6px',
                backgroundColor: '#fef2f2',
                border: '1px solid #fecaca',
                fontSize: '12px',
                fontWeight: '700',
                color: '#dc2626',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
            >
              <LogOut size={13} />
              Revoke All
            </button>
          )}
        </div>

        {/* Success/Error Messages */}
        {successMessage && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '10px 24px',
              backgroundColor: '#f0fdf4',
              borderBottom: '1px solid #bbf7d0',
            }}
          >
            <CheckCircle size={14} color="#16a34a" />
            <span
              style={{ fontSize: '12px', fontWeight: '600', color: '#166534' }}
            >
              {successMessage}
            </span>
          </div>
        )}

        {errorMessage && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '10px 24px',
              backgroundColor: '#fef2f2',
              borderBottom: '1px solid #fecaca',
            }}
          >
            <AlertTriangle size={14} color="#dc2626" />
            <span
              style={{ fontSize: '12px', fontWeight: '600', color: '#991b1b' }}
            >
              {errorMessage}
            </span>
          </div>
        )}

        {/* Sessions List */}
        <div
          style={{
            flex: 1,
            overflowY: 'auto',
            padding: '16px 24px',
          }}
        >
          {isLoading ? (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '48px 0',
                gap: '12px',
              }}
            >
              <Loader2
                size={28}
                color="#2563eb"
                style={{ animation: 'spin 1s linear infinite' }}
              />
              <p
                style={{
                  fontSize: '13px',
                  fontWeight: '500',
                  color: '#64748b',
                  margin: 0,
                }}
              >
                Loading sessions...
              </p>
            </div>
          ) : sessions.length === 0 ? (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '48px 0',
                gap: '12px',
              }}
            >
              <div
                style={{
                  width: '56px',
                  height: '56px',
                  borderRadius: '14px',
                  backgroundColor: '#f1f5f9',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Monitor size={24} color="#94a3b8" />
              </div>
              <p
                style={{
                  fontSize: '14px',
                  fontWeight: '600',
                  color: '#475569',
                  margin: 0,
                }}
              >
                No active sessions
              </p>
              <p
                style={{
                  fontSize: '12px',
                  color: '#94a3b8',
                  margin: 0,
                }}
              >
                This user has no active login sessions
              </p>
            </div>
          ) : (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '10px',
              }}
            >
              {sessions.map((session) => {
                const device = parseDeviceInfo(session.deviceInfo);
                const isRevoking = revokingSessionId === session.id;

                return (
                  <div
                    key={session.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '16px',
                      padding: '16px',
                      borderRadius: '12px',
                      border: '1px solid #e2e8f0',
                      backgroundColor: '#ffffff',
                      transition: 'all 0.15s ease',
                      opacity: isRevoking ? 0.5 : 1,
                    }}
                    onMouseEnter={(e) => {
                      if (!isRevoking) {
                        e.currentTarget.style.borderColor = '#cbd5e1';
                        e.currentTarget.style.boxShadow =
                          '0 2px 8px rgba(0,0,0,0.06)';
                      }
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.borderColor = '#e2e8f0';
                      e.currentTarget.style.boxShadow = 'none';
                    }}
                  >
                    {/* Device Icon */}
                    <div
                      style={{
                        width: '44px',
                        height: '44px',
                        borderRadius: '12px',
                        backgroundColor: '#f1f5f9',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      <DeviceIcon type={device.icon} size={20} />
                    </div>

                    {/* Session Details */}
                    <div style={{ flex: 1, minWidth: 0 }}>
                      {/* Browser & OS */}
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px',
                          flexWrap: 'wrap',
                        }}
                      >
                        <p
                          style={{
                            margin: 0,
                            fontSize: '14px',
                            fontWeight: '700',
                            color: '#0f172a',
                          }}
                        >
                          {device.browser}
                        </p>
                        <span
                          style={{
                            fontSize: '12px',
                            color: '#94a3b8',
                          }}
                        >
                          •
                        </span>
                        <span
                          style={{
                            fontSize: '13px',
                            fontWeight: '500',
                            color: '#475569',
                          }}
                        >
                          {device.os}
                        </span>

                        {session.rememberMe && (
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '3px',
                              padding: '2px 8px',
                              borderRadius: '4px',
                              backgroundColor: '#fef3c7',
                              border: '1px solid #fde68a',
                              fontSize: '10px',
                              fontWeight: '700',
                              color: '#92400e',
                            }}
                          >
                            <Shield size={9} />
                            Extended
                          </span>
                        )}
                      </div>

                      {/* IP & Timing */}
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '12px',
                          marginTop: '6px',
                          flexWrap: 'wrap',
                        }}
                      >
                        {session.ipAddress && (
                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '4px',
                            }}
                          >
                            <Globe size={11} color="#94a3b8" />
                            <span
                              style={{
                                fontSize: '12px',
                                fontWeight: '500',
                                color: '#64748b',
                                fontFamily: 'monospace',
                              }}
                            >
                              {session.ipAddress}
                            </span>
                          </div>
                        )}

                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '4px',
                          }}
                        >
                          <Clock size={11} color="#94a3b8" />
                          <span
                            style={{
                              fontSize: '12px',
                              fontWeight: '500',
                              color: '#64748b',
                            }}
                          >
                            {formatRelativeTime(session.createdAt)}
                          </span>
                        </div>

                        <span
                          style={{
                            fontSize: '11px',
                            fontWeight: '500',
                            color: '#94a3b8',
                          }}
                        >
                          {formatExpiryDate(session.expiresAt)}
                        </span>
                      </div>
                    </div>

                    {/* Revoke Button */}
                    <button
                      onClick={() => handleRevokeSession(session.id)}
                      disabled={isRevoking}
                      title="Revoke session"
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        width: '36px',
                        height: '36px',
                        borderRadius: '8px',
                        border: '1px solid #fecaca',
                        backgroundColor: '#fef2f2',
                        cursor: isRevoking ? 'not-allowed' : 'pointer',
                        transition: 'all 0.15s ease',
                        flexShrink: 0,
                      }}
                      onMouseEnter={(e) => {
                        if (!isRevoking) {
                          e.currentTarget.style.backgroundColor = '#fee2e2';
                          e.currentTarget.style.borderColor = '#f87171';
                        }
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.backgroundColor = '#fef2f2';
                        e.currentTarget.style.borderColor = '#fecaca';
                      }}
                    >
                      {isRevoking ? (
                        <Loader2
                          size={14}
                          color="#dc2626"
                          style={{ animation: 'spin 1s linear infinite' }}
                        />
                      ) : (
                        <Trash2 size={14} color="#dc2626" />
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '16px 24px',
            borderTop: '1px solid #e2e8f0',
            backgroundColor: '#f8fafc',
          }}
        >
          <p
            style={{
              fontSize: '11px',
              color: '#94a3b8',
              margin: 0,
              fontWeight: '500',
            }}
          >
            Sessions auto-expire based on login duration
          </p>
          <button
            onClick={onClose}
            style={{
              padding: '8px 20px',
              borderRadius: '8px',
              backgroundColor: '#0f172a',
              color: '#ffffff',
              fontSize: '13px',
              fontWeight: '700',
              border: 'none',
              cursor: 'pointer',
            }}
          >
            Close
          </button>
        </div>
      </div>

      {/* Revoke All Confirmation Overlay */}
      {showRevokeAllConfirm && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.3)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1001,
          }}
        >
          <div
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '12px',
              width: '420px',
              maxWidth: '90%',
              boxShadow: '0 20px 40px rgba(0, 0, 0, 0.15)',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                padding: '24px',
                textAlign: 'center',
              }}
            >
              <div
                style={{
                  width: '48px',
                  height: '48px',
                  borderRadius: '12px',
                  backgroundColor: '#fef2f2',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto 16px',
                }}
              >
                <AlertTriangle size={24} color="#dc2626" />
              </div>

              <h3
                style={{
                  fontSize: '18px',
                  fontWeight: '800',
                  color: '#0f172a',
                  margin: '0 0 8px 0',
                }}
              >
                Revoke All Sessions
              </h3>

              <p
                style={{
                  fontSize: '14px',
                  color: '#475569',
                  margin: 0,
                  lineHeight: 1.6,
                }}
              >
                This will force{' '}
                <strong style={{ color: '#0f172a' }}>@{username}</strong> to
                log out from all devices. Are you sure?
              </p>
            </div>

            <div
              style={{
                display: 'flex',
                gap: '12px',
                padding: '16px 24px',
                borderTop: '1px solid #e2e8f0',
                backgroundColor: '#f8fafc',
              }}
            >
              <button
                onClick={() => setShowRevokeAllConfirm(false)}
                disabled={isRevokingAll}
                style={{
                  flex: 1,
                  padding: '10px',
                  borderRadius: '8px',
                  backgroundColor: '#ffffff',
                  color: '#475569',
                  fontSize: '13px',
                  fontWeight: '700',
                  border: '1px solid #e2e8f0',
                  cursor: 'pointer',
                }}
              >
                Cancel
              </button>

              <button
                onClick={handleRevokeAll}
                disabled={isRevokingAll}
                style={{
                  flex: 1,
                  padding: '10px',
                  borderRadius: '8px',
                  backgroundColor: isRevokingAll ? '#fca5a5' : '#dc2626',
                  color: '#ffffff',
                  fontSize: '13px',
                  fontWeight: '700',
                  border: 'none',
                  cursor: isRevokingAll ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                }}
              >
                {isRevokingAll ? (
                  <>
                    <Loader2
                      size={14}
                      style={{ animation: 'spin 1s linear infinite' }}
                    />
                    Revoking...
                  </>
                ) : (
                  <>
                    <LogOut size={14} />
                    Revoke All
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}