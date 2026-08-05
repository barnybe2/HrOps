'use client';

import { Activity, ShieldAlert, Lock, KeyRound } from 'lucide-react';
import type { OverviewCardsProps, CardType } from '@/types/dashboard.types';

export default function OverviewCards({
  activeUsers,
  failedLoginsToday,
  lockedAccounts,
  passwordChangesToday,
  onCardClick,
}: OverviewCardsProps) {
  const handleCardClick = (card: CardType) => {
    if (onCardClick) {
      onCardClick(card);
    }
  };

  const cardStyle = (clickable: boolean): React.CSSProperties => ({
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    padding: '12px 16px',
    borderRadius: '12px',
    border: '1px solid #e2e8f0',
    backgroundColor: '#ffffff',
    boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
    transition: 'box-shadow 0.2s ease, transform 0.2s ease',
    cursor: clickable ? 'pointer' : 'default',
  });

  const handleMouseEnter = (e: React.MouseEvent<HTMLDivElement>) => {
    e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.1)';
    e.currentTarget.style.transform = 'translateY(-1px)';
  };

  const handleMouseLeave = (e: React.MouseEvent<HTMLDivElement>) => {
    e.currentTarget.style.boxShadow = '0 1px 3px rgba(0,0,0,0.06)';
    e.currentTarget.style.transform = 'translateY(0)';
  };

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(4, 1fr)',
        gap: '12px',
        marginBottom: '20px',
      }}
    >
      {/* Active Users */}
      <div
        style={cardStyle(!!onCardClick)}
        onClick={() => handleCardClick('activeUsers')}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        role={onCardClick ? 'button' : undefined}
        tabIndex={onCardClick ? 0 : undefined}
      >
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
          <Activity size={20} style={{ color: '#1d4ed8' }} />
        </div>
        <div>
          <p
            style={{
              fontSize: '11px',
              fontWeight: '600',
              color: '#475569',
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
              lineHeight: 1,
              margin: 0,
            }}
          >
            Active Users
          </p>
          <h2
            style={{
              fontSize: '22px',
              fontWeight: '800',
              color: '#0f172a',
              lineHeight: 1,
              margin: '4px 0 0 0',
            }}
          >
            {activeUsers.toLocaleString()}
          </h2>
        </div>
      </div>

      {/* Failed Logins */}
      <div
        style={cardStyle(!!onCardClick)}
        onClick={() => handleCardClick('failedLogins')}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        role={onCardClick ? 'button' : undefined}
        tabIndex={onCardClick ? 0 : undefined}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '40px',
            height: '40px',
            borderRadius: '10px',
            backgroundColor: '#fee2e2',
            flexShrink: 0,
          }}
        >
          <ShieldAlert size={20} style={{ color: '#dc2626' }} />
        </div>
        <div>
          <p
            style={{
              fontSize: '11px',
              fontWeight: '600',
              color: '#475569',
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
              lineHeight: 1,
              margin: 0,
            }}
          >
            Failed Logins
          </p>
          <h2
            style={{
              fontSize: '22px',
              fontWeight: '800',
              color: failedLoginsToday > 10 ? '#dc2626' : '#0f172a',
              lineHeight: 1,
              margin: '4px 0 0 0',
            }}
          >
            {failedLoginsToday.toLocaleString()}
          </h2>
        </div>
      </div>

      {/* Locked Accounts */}
      <div
        style={cardStyle(!!onCardClick)}
        onClick={() => handleCardClick('lockedAccounts')}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        role={onCardClick ? 'button' : undefined}
        tabIndex={onCardClick ? 0 : undefined}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '40px',
            height: '40px',
            borderRadius: '10px',
            backgroundColor: '#fef3c7',
            flexShrink: 0,
          }}
        >
          <Lock size={20} style={{ color: '#d97706' }} />
        </div>
        <div>
          <p
            style={{
              fontSize: '11px',
              fontWeight: '600',
              color: '#475569',
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
              lineHeight: 1,
              margin: 0,
            }}
          >
            Locked Accounts
          </p>
          <h2
            style={{
              fontSize: '22px',
              fontWeight: '800',
              color: lockedAccounts > 0 ? '#d97706' : '#0f172a',
              lineHeight: 1,
              margin: '4px 0 0 0',
            }}
          >
            {lockedAccounts.toLocaleString()}
          </h2>
        </div>
      </div>

      {/* Password Changes */}
      <div
        style={cardStyle(!!onCardClick)}
        onClick={() => handleCardClick('passwordChanges')}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        role={onCardClick ? 'button' : undefined}
        tabIndex={onCardClick ? 0 : undefined}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '40px',
            height: '40px',
            borderRadius: '10px',
            backgroundColor: '#dcfce7',
            flexShrink: 0,
          }}
        >
          <KeyRound size={20} style={{ color: '#16a34a' }} />
        </div>
        <div>
          <p
            style={{
              fontSize: '11px',
              fontWeight: '600',
              color: '#475569',
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
              lineHeight: 1,
              margin: 0,
            }}
          >
            Password Changes
          </p>
          <h2
            style={{
              fontSize: '22px',
              fontWeight: '800',
              color: '#0f172a',
              lineHeight: 1,
              margin: '4px 0 0 0',
            }}
          >
            {passwordChangesToday.toLocaleString()}
          </h2>
        </div>
      </div>
    </div>
  );
}