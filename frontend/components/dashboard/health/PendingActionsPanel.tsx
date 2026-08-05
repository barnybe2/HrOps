'use client';

import { ClipboardList, UserCog, ArrowRight } from 'lucide-react';
import type { CardType } from '@/types/dashboard.types';

interface Props {
  roleAssignments: number;
  onCardClick?: (card: CardType) => void;
}

export default function PendingActionsPanel({
  roleAssignments,
  onCardClick,
}: Props) {
  const handleClick = (card: CardType) => {
    if (onCardClick) {
      onCardClick(card);
    }
  };

  return (
    <div
      style={{
        borderRadius: '12px',
        border: '1px solid #e2e8f0',
        backgroundColor: '#ffffff',
        padding: '20px',
        boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
      }}
    >
      {/* Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '16px',
          paddingBottom: '14px',
          borderBottom: '1px solid #e2e8f0',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '34px',
              height: '34px',
              borderRadius: '10px',
              backgroundColor: '#fef3c7',
              flexShrink: 0,
            }}
          >
            <ClipboardList size={17} style={{ color: '#d97706' }} />
          </div>
          <div>
            <h2
              style={{
                fontSize: '16px',
                fontWeight: '700',
                color: '#0f172a',
                margin: 0,
              }}
            >
              Pending Actions
            </h2>
            <p
              style={{
                fontSize: '12px',
                fontWeight: '500',
                color: '#475569',
                margin: '2px 0 0 0',
              }}
            >
              Requests awaiting approval
            </p>
          </div>
        </div>

        {/* Total Badge */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            padding: '6px 12px',
            borderRadius: '9999px',
            backgroundColor: roleAssignments > 0 ? '#fef3c7' : '#f0fdf4',
            border: `1px solid ${roleAssignments > 0 ? '#fde68a' : '#bbf7d0'}`,
          }}
        >
          <span
            style={{
              fontSize: '12px',
              fontWeight: '700',
              color: roleAssignments > 0 ? '#d97706' : '#16a34a',
            }}
          >
            {roleAssignments} Pending
          </span>
        </div>
      </div>

      {/* Role Assignments */}
      <div
        onClick={() => handleClick('pendingRoleAssignments')}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '14px 16px',
          borderRadius: '10px',
          border: '1px solid #e2e8f0',
          backgroundColor: roleAssignments > 0 ? '#fffbeb' : '#ffffff',
          cursor: onCardClick ? 'pointer' : 'default',
          transition: 'all 0.2s ease',
        }}
        onMouseEnter={(e) => {
          if (onCardClick) {
            e.currentTarget.style.backgroundColor = '#f8fafc';
            e.currentTarget.style.borderColor = '#cbd5e1';
            e.currentTarget.style.transform = 'translateY(-1px)';
          }
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.backgroundColor =
            roleAssignments > 0 ? '#fffbeb' : '#ffffff';
          e.currentTarget.style.borderColor = '#e2e8f0';
          e.currentTarget.style.transform = 'translateY(0)';
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '40px',
              height: '40px',
              borderRadius: '10px',
              backgroundColor: '#dbeafe',
              flexShrink: 0,
            }}
          >
            <UserCog size={20} style={{ color: '#1d4ed8' }} />
          </div>
          <div>
            <span
              style={{
                fontSize: '14px',
                fontWeight: '600',
                color: '#0f172a',
                display: 'block',
              }}
            >
              Role Assignments
            </span>
            <span
              style={{
                fontSize: '12px',
                fontWeight: '500',
                color: '#64748b',
              }}
            >
              New users awaiting role assignment
            </span>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              minWidth: '32px',
              height: '32px',
              padding: '0 10px',
              borderRadius: '9999px',
              backgroundColor: roleAssignments > 0 ? '#d97706' : '#16a34a',
              color: '#ffffff',
              fontSize: '14px',
              fontWeight: '700',
            }}
          >
            {roleAssignments}
          </span>
          {onCardClick && (
            <ArrowRight size={18} style={{ color: '#94a3b8' }} />
          )}
        </div>
      </div>

      {/* Empty State or Info */}
      {roleAssignments === 0 && (
        <div
          style={{
            marginTop: '12px',
            padding: '12px',
            borderRadius: '8px',
            backgroundColor: '#f0fdf4',
            border: '1px solid #bbf7d0',
            textAlign: 'center',
          }}
        >
          <p
            style={{
              fontSize: '12px',
              fontWeight: '500',
              color: '#16a34a',
              margin: 0,
            }}
          >
            ✓ All caught up! No pending actions.
          </p>
        </div>
      )}
    </div>
  );
}