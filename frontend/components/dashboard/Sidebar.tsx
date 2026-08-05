'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useMemo, useSyncExternalStore } from 'react';
import { sidebarSections } from '@/lib/sidebar-items';
import { hasPermission } from '@/lib/permissions';
import { Shield } from 'lucide-react';

function subscribeHydration() {
  return () => {};
}

function getHydrationSnapshot() {
  return true;
}

function getHydrationServerSnapshot() {
  return false;
}

// Normalize path: remove trailing slash (except for root "/")
function normalizePath(path: string): string {
  if (path === '/') return path;
  return path.endsWith('/') ? path.slice(0, -1) : path;
}

export default function Sidebar() {
  const pathname = usePathname();
  const isHydrated = useSyncExternalStore(
    subscribeHydration,
    getHydrationSnapshot,
    getHydrationServerSnapshot,
  );

  const sections = useMemo(() => {
    if (!isHydrated) return [];

    return sidebarSections
      .map((section) => ({
        ...section,
        items: section.items.filter(
          (item) => !item.permission || hasPermission(item.permission),
        ),
      }))
      .filter((section) => section.items.length > 0);
  }, [isHydrated]);

  const activeHref = useMemo(() => {
    if (!isHydrated) return null;

    const normalizedPathname = normalizePath(pathname);

    const allItems = sections.flatMap((section) => section.items);

    // Score each item by how well it matches
    let bestMatch: string | null = null;
    let bestScore = -1;

    for (const item of allItems) {
      const normalizedHref = normalizePath(item.href);

      // Exact match = highest priority
      if (normalizedPathname === normalizedHref) {
        // Exact match — return immediately, can't beat this
        return item.href;
      }

      // Prefix match — pathname starts with this href
      if (normalizedPathname.startsWith(normalizedHref + '/')) {
        const score = normalizedHref.length;
        if (score > bestScore) {
          bestScore = score;
          bestMatch = item.href;
        }
      }
    }

    return bestMatch;
  }, [pathname, sections, isHydrated]);

  return (
    <aside
      style={{
        width: '268px',
        minHeight: '100vh',
        background: 'linear-gradient(180deg, #0a0f1a 0%, #0d1424 100%)',
        borderRight: '1px solid rgba(255, 255, 255, 0.06)',
        display: 'flex',
        flexDirection: 'column',
        position: 'relative',
      }}
    >
      {/* Subtle side accent */}
      <div style={{
        position: 'absolute',
        top: 0,
        left: 0,
        width: '3px',
        height: '100%',
        background: 'linear-gradient(180deg, #1d4ed8, #0891b2 50%, transparent 100%)',
        opacity: 0.4,
      }} />

      {/* Logo / Brand */}
      <div
        style={{
          height: '72px',
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          padding: '0 20px',
          borderBottom: '1px solid rgba(255, 255, 255, 0.06)',
        }}
      >
        <div style={{
          width: '36px',
          height: '36px',
          borderRadius: '10px',
          backgroundColor: '#1d4ed8',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: '0 4px 12px rgba(29, 78, 216, 0.2)',
          flexShrink: 0,
        }}>
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#ffffff"
            strokeWidth="2"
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
        <div>
          <h1
            style={{
              fontSize: '15px',
              fontWeight: '800',
              color: '#f1f5f9',
              letterSpacing: '-0.02em',
              margin: 0,
              lineHeight: 1.2,
            }}
          >
            HCO Service
          </h1>
          <p
            style={{
              fontSize: '10px',
              fontWeight: '600',
              color: '#475569',
              letterSpacing: '0.04em',
              margin: '2px 0 0 0',
              textTransform: 'uppercase',
            }}
          >
            Multichoice Ethiopia
          </p>
        </div>
      </div>

      {/* Navigation */}
      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '20px 12px',
        }}
      >
        {!isHydrated ? (
          <p
            style={{
              fontSize: '11px',
              fontWeight: '700',
              color: '#475569',
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
              padding: '0 12px',
            }}
          >
            Loading menu...
          </p>
        ) : (
          sections.map((section, sectionIdx) => (
            <div key={section.section} style={{ marginBottom: '24px' }}>
              {/* Section divider (not for first section) */}
              {sectionIdx > 0 && (
                <div style={{
                  height: '1px',
                  backgroundColor: 'rgba(255, 255, 255, 0.04)',
                  margin: '0 12px 16px',
                }} />
              )}

              <p
                style={{
                  fontSize: '10px',
                  fontWeight: '700',
                  color: '#475569',
                  textTransform: 'uppercase',
                  letterSpacing: '0.08em',
                  margin: '0 0 8px 0',
                  padding: '0 12px',
                }}
              >
                {section.section}
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                {section.items.map((item) => {
                  const isActive = normalizePath(item.href) === normalizePath(activeHref || '');
                  const Icon = item.icon;

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '10px',
                        padding: '9px 12px',
                        borderRadius: '8px',
                        fontSize: '13px',
                        fontWeight: isActive ? '700' : '500',
                        textDecoration: 'none',
                        transition: 'all 0.15s ease',
                        backgroundColor: isActive ? 'rgba(29, 78, 216, 0.12)' : 'transparent',
                        color: isActive ? '#f1f5f9' : '#94a3b8',
                        position: 'relative',
                        letterSpacing: isActive ? '0' : '0.01em',
                      }}
                      onMouseEnter={(e) => {
                        if (!isActive) {
                          e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.04)';
                          e.currentTarget.style.color = '#e2e8f0';
                        }
                      }}
                      onMouseLeave={(e) => {
                        if (!isActive) {
                          e.currentTarget.style.backgroundColor = 'transparent';
                          e.currentTarget.style.color = '#94a3b8';
                        }
                      }}
                    >
                      {/* Active indicator bar */}
                      {isActive && (
                        <div style={{
                          position: 'absolute',
                          left: '0',
                          top: '50%',
                          transform: 'translateY(-50%)',
                          width: '3px',
                          height: '20px',
                          borderRadius: '0 2px 2px 0',
                          backgroundColor: '#1d4ed8',
                          boxShadow: '0 0 8px rgba(29, 78, 216, 0.4)',
                        }} />
                      )}

                      <div style={{
                        width: '32px',
                        height: '32px',
                        borderRadius: '8px',
                        backgroundColor: isActive ? 'rgba(29, 78, 216, 0.15)' : 'transparent',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                        transition: 'background-color 0.15s ease',
                      }}>
                        <Icon
                          size={17}
                          style={{
                            color: isActive ? '#3b82f6' : '#64748b',
                            transition: 'color 0.15s ease',
                          }}
                        />
                      </div>
                      <span>{item.title}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Footer */}
      <div
        style={{
          padding: '14px 20px',
          borderTop: '1px solid rgba(255, 255, 255, 0.06)',
        }}
      >
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '5px',
        }}>
          <Shield size={10} color="#1e293b" />
          <p
            style={{
              fontSize: '9px',
              fontWeight: '600',
              color: '#1e293b',
              letterSpacing: '0.04em',
              margin: 0,
              textAlign: 'center',
            }}
          >
            © {new Date().getFullYear()} HCO Service Management
          </p>
        </div>
      </div>
    </aside>
  );
}