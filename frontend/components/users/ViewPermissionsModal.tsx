'use client';

interface Permission {
  id: string;
  name: string;
  code: string;
  module: string;
}

interface Props {
  open: boolean;
  onClose: () => void;
  role: string;
  permissions: Permission[];
}

export default function ViewPermissionsModal({
  open,
  onClose,
  role,
  permissions,
}: Props) {
  if (!open) return null;

  const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.4)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 50,
      }}
      onClick={handleBackdropClick}
    >
      <div style={{
        backgroundColor: '#ffffff',
        padding: '24px',
        borderRadius: '12px',
        width: '700px',
        border: '1px solid #e2e8f0',
        boxShadow: '0 10px 40px rgba(0,0,0,0.15)',
        maxHeight: '80vh',
        display: 'flex',
        flexDirection: 'column',
      }}>
        {/* Header */}
        <div style={{
          marginBottom: '20px',
          paddingBottom: '16px',
          borderBottom: '1px solid #e2e8f0',
        }}>
          <h2 style={{
            fontSize: '18px',
            fontWeight: '700',
            color: '#0f172a',
            margin: 0,
          }}>
            User Permissions
          </h2>
          <p style={{
            fontSize: '13px',
            fontWeight: '500',
            color: '#475569',
            margin: '4px 0 0 0',
          }}>
            Role: <span style={{
              fontWeight: '700',
              color: '#0c4a6e',
            }}>{role || 'N/A'}</span>
          </p>
        </div>

        {/* Permissions Table */}
        <div style={{
          overflowY: 'auto',
          flex: 1,
          borderRadius: '8px',
          border: '1px solid #e2e8f0',
        }}>
          <table style={{
            width: '100%',
            borderCollapse: 'collapse',
          }}>
            {/* Table Header */}
            <thead>
              <tr style={{ backgroundColor: '#0f172a' }}>
                <th style={{
                  padding: '12px 16px',
                  textAlign: 'left',
                  fontSize: '11px',
                  fontWeight: '700',
                  letterSpacing: '0.05em',
                  textTransform: 'uppercase',
                  color: '#ffffff',
                }}>
                  Module
                </th>
                <th style={{
                  padding: '12px 16px',
                  textAlign: 'left',
                  fontSize: '11px',
                  fontWeight: '700',
                  letterSpacing: '0.05em',
                  textTransform: 'uppercase',
                  color: '#ffffff',
                }}>
                  Permission
                </th>
                <th style={{
                  padding: '12px 16px',
                  textAlign: 'left',
                  fontSize: '11px',
                  fontWeight: '700',
                  letterSpacing: '0.05em',
                  textTransform: 'uppercase',
                  color: '#ffffff',
                }}>
                  Code
                </th>
              </tr>
            </thead>

            {/* Table Body */}
            <tbody>
              {permissions.length === 0 ? (
                <tr>
                  <td
                    colSpan={3}
                    style={{
                      padding: '40px 16px',
                      textAlign: 'center',
                      fontSize: '14px',
                      fontWeight: '500',
                      color: '#64748b',
                    }}
                  >
                    No permissions found
                  </td>
                </tr>
              ) : (
                permissions.map((permission) => (
                  <tr
                    key={permission.id}
                    style={{
                      borderBottom: '1px solid #e2e8f0',
                      transition: 'background-color 0.2s ease',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.backgroundColor = '#dbeafe';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = 'transparent';
                    }}
                  >
                    <td style={{
                      padding: '12px 16px',
                      fontSize: '13px',
                      fontWeight: '600',
                      color: '#1f2937',
                    }}>
                      {permission.module}
                    </td>
                    <td style={{
                      padding: '12px 16px',
                      fontSize: '13px',
                      fontWeight: '600',
                      color: '#1f2937',
                    }}>
                      {permission.name}
                    </td>
                    <td style={{
                      padding: '12px 16px',
                    }}>
                      <span style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        borderRadius: '9999px',
                        backgroundColor: '#0c4a6e',
                        padding: '5px 12px',
                        fontSize: '11px',
                        fontWeight: '700',
                        color: '#ffffff',
                      }}>
                        {permission.code}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Footer */}
        <div style={{
          display: 'flex',
          justifyContent: 'flex-end',
          marginTop: '20px',
          paddingTop: '16px',
          borderTop: '1px solid #e2e8f0',
        }}>
          <button
            onClick={onClose}
            style={{
              padding: '10px 20px',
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
    </div>
  );
}