// src/components/user/WelcomeSection.tsx

'use client';

import {
  Sparkles, FileText, Upload, MessageSquare,
  CheckCircle2, Heart, Rocket, ArrowRight,
} from 'lucide-react';

interface Props {
  userName: string;
  hasOnboarding: boolean;
  onboardingProgramName?: string;
}

export default function WelcomeSection({ userName, hasOnboarding, onboardingProgramName }: Props) {
  const features = [
    {
      icon: FileText,
      title: 'HR Letters & Documents',
      description: 'Request and process HR letters and other official documents.',
      iconBg: '#dbeafe',
      iconColor: '#2563eb',
    },
    {
      icon: Upload,
      title: 'Document Upload',
      description: 'Upload important documents such as your CV, certificates, and other documents requested by HR.',
      iconBg: '#ede9fe',
      iconColor: '#7c3aed',
    },
    {
      icon: MessageSquare,
      title: 'HR Requests',
      description: 'Easily manage your HR-related requests and documents in one place.',
      iconBg: '#dcfce7',
      iconColor: '#16a34a',
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>

      {/* Welcome Card */}
      <div style={{ backgroundColor: '#ffffff', borderRadius: '10px', border: '1px solid #e2e8f0', boxShadow: '0 1px 2px rgba(0,0,0,0.04)', overflow: 'hidden' }}>
        {/* Header */}
        <div style={{ padding: '20px 24px', borderBottom: '1px solid #f1f5f9', display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div style={{ width: '44px', height: '44px', borderRadius: '10px', backgroundColor: hasOnboarding ? '#fef3c7' : '#dbeafe', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            {hasOnboarding
              ? <Rocket size={22} style={{ color: '#d97706' }} />
              : <Sparkles size={22} style={{ color: '#2563eb' }} />
            }
          </div>
          <div>
            <h2 style={{ margin: 0, fontSize: '18px', fontWeight: '800', color: '#0a0f1a', letterSpacing: '-0.02em' }}>
              {hasOnboarding ? 'Welcome to the Team!' : 'Welcome!'}
            </h2>
            <p style={{ margin: '2px 0 0', fontSize: '12px', color: '#64748b', fontWeight: '500' }}>
              {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
            </p>
          </div>
        </div>

        {/* Body */}
        <div style={{ padding: '24px' }}>
          <p style={{ margin: '0 0 6px', fontSize: '15px', color: '#0f172a', fontWeight: '600' }}>
            Dear <span style={{ color: '#1d4ed8' }}>{userName}</span>,
          </p>

          {hasOnboarding ? (
            <p style={{ margin: '0 0 16px', fontSize: '13px', color: '#475569', lineHeight: 1.7 }}>
              We're delighted to have you join our team, and we're excited to have you with us!
            </p>
          ) : (
            <p style={{ margin: '0 0 16px', fontSize: '13px', color: '#475569', lineHeight: 1.7 }}>
              Welcome to our Human Capital Management Platform. We're here to make your HR experience simpler and more convenient.
            </p>
          )}

          {/* Onboarding enrollment badge */}
          {hasOnboarding && onboardingProgramName && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '12px 16px', backgroundColor: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: '8px', marginBottom: '20px' }}>
              <CheckCircle2 size={16} style={{ color: '#16a34a', flexShrink: 0 }} />
              <div>
                <p style={{ margin: 0, fontSize: '11px', fontWeight: '700', color: '#166534', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Enrolled In</p>
                <p style={{ margin: '1px 0 0', fontSize: '13px', fontWeight: '600', color: '#15803d' }}>{onboardingProgramName}</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* What is this system */}
      <div style={{ backgroundColor: '#ffffff', borderRadius: '10px', border: '1px solid #e2e8f0', boxShadow: '0 1px 2px rgba(0,0,0,0.04)', overflow: 'hidden' }}>
        <div style={{ padding: '12px 16px', borderBottom: '1px solid #f1f5f9', backgroundColor: '#f8fafc', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Sparkles size={14} style={{ color: '#2563eb' }} />
          <h3 style={{ margin: 0, fontSize: '12px', fontWeight: '700', color: '#0f172a', letterSpacing: '-0.01em' }}>What is this system?</h3>
        </div>

        <div style={{ padding: '20px 24px' }}>
          <p style={{ margin: '0 0 20px', fontSize: '13px', color: '#475569', lineHeight: 1.7 }}>
            This is our <strong style={{ color: '#0f172a' }}>Human Capital Management Platform</strong>, designed to make it easier for you to connect and interact with our HR team digitally.
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px' }}>
            {features.map((feature, index) => (
              <div
                key={index}
                style={{
                  padding: '16px',
                  borderRadius: '8px',
                  border: '1px solid #e2e8f0',
                  backgroundColor: '#ffffff',
                  transition: 'all 0.15s',
                }}
              >
                <div style={{ width: '36px', height: '36px', borderRadius: '8px', backgroundColor: feature.iconBg, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '12px' }}>
                  <feature.icon size={18} style={{ color: feature.iconColor }} />
                </div>
                <p style={{ margin: '0 0 4px', fontSize: '12px', fontWeight: '700', color: '#0f172a' }}>{feature.title}</p>
                <p style={{ margin: 0, fontSize: '11px', color: '#64748b', lineHeight: 1.5 }}>{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Closing message */}
      <div style={{ backgroundColor: '#ffffff', borderRadius: '10px', border: '1px solid #e2e8f0', boxShadow: '0 1px 2px rgba(0,0,0,0.04)', overflow: 'hidden' }}>
        <div style={{ padding: '16px 24px', display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
          <div style={{ width: '36px', height: '36px', borderRadius: '8px', backgroundColor: '#fef2f2', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <Heart size={16} style={{ color: '#dc2626' }} />
          </div>
          <div>
            <p style={{ margin: 0, fontSize: '13px', color: '#475569', lineHeight: 1.7 }}>
              We're here to make your HR experience <strong style={{ color: '#0f172a' }}>simpler, faster, and more convenient.</strong>
              {hasOnboarding
                ? " We're happy to have you on board and look forward to working with you!"
                : ' If you have any questions, feel free to reach out to our HR team.'
              }
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}