// src/app/dashboard/user/page.tsx

'use client';

import { useState, useEffect, useRef } from 'react';
import {
  User, Mail, Phone, MapPin, Calendar, Briefcase, Building2, Shield,
  Camera, Trash2, Loader2, AlertCircle, CheckCircle, Hash, Clock,
  Heart, CreditCard, UserCheck, ArrowLeft, ChevronDown, Users, Star,
  Edit3, Save, X, Sparkles, ListChecks, Rocket,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import {
  getMyProfile, uploadProfileImage, removeProfileImage, getProfileImageUrl,
  updatePersonalInfo, updateEmergencyContact,
  type ProfileData, type OrgChainNode,
} from '@/services/profile.service';
import {
  getMyOnboardingStatus,
  sendWelcomeEmail,
  type OnboardingStatusResponse,
} from '@/services/user-onboarding.service';
import WelcomeSection from '@/components/user/WelcomeSection';
import MyOnboardingSection from '@/components/user/MyOnboardingSection';

type TabType = 'profile' | 'welcome' | 'onboarding';

export default function ProfilePage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [onboardingStatus, setOnboardingStatus] = useState<OnboardingStatusResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [uploading, setUploading] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [imageMessage, setImageMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [welcomeEmailSent, setWelcomeEmailSent] = useState(false);
  const [onboardingLoaded, setOnboardingLoaded] = useState(false);

  const [editingPersonal, setEditingPersonal] = useState(false);
  const [editingEmergency, setEditingEmergency] = useState(false);
  const [savingPersonal, setSavingPersonal] = useState(false);
  const [savingEmergency, setSavingEmergency] = useState(false);
  const [personalForm, setPersonalForm] = useState({ phone_number: '', address: '' });
  const [emergencyForm, setEmergencyForm] = useState({ emergency_contact_name: '', emergency_contact_phone: '' });
  const [saveMessage, setSaveMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [activeTab, setActiveTab] = useState<TabType>('profile');

  useEffect(() => { loadProfile(); }, []);
  useEffect(() => { if (imageMessage) { const t = setTimeout(() => setImageMessage(null), 4000); return () => clearTimeout(t); } }, [imageMessage]);
  useEffect(() => { if (saveMessage) { const t = setTimeout(() => setSaveMessage(null), 4000); return () => clearTimeout(t); } }, [saveMessage]);

  const loadProfile = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getMyProfile();
      setProfile(data);
      setPersonalForm({ phone_number: data.employee.phone_number || '', address: data.employee.address || '' });
      setEmergencyForm({ emergency_contact_name: data.employee.emergency_contact_name || '', emergency_contact_phone: data.employee.emergency_contact_phone || '' });
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to load profile.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!profile || onboardingLoaded) return;
    loadOnboardingStatus();
  }, [profile, onboardingLoaded]);

  const loadOnboardingStatus = async () => {
    try {
      const statusData = await getMyOnboardingStatus();
      console.log('[Profile] Onboarding status:', statusData);
      setOnboardingStatus(statusData);

      if (statusData.hasActiveOnboarding && statusData.onboarding) {
        setActiveTab('onboarding');
      } else if (statusData.shouldShowWelcome) {
        setActiveTab('welcome');
      }

      // Send welcome email if not yet sent — no longer depends on isFirstLogin
      if (!statusData.welcomeEmailSent && !welcomeEmailSent) {
        try {
          console.log('[Profile] Triggering welcome email...');
          const emailResult = await sendWelcomeEmail();
          console.log('[Profile] Welcome email result:', emailResult);
          setWelcomeEmailSent(true);
        } catch (e: any) {
          console.error('[Profile] Welcome email error:', e?.response?.status, e?.response?.data || e?.message);
        }
      } else {
        console.log('[Profile] Welcome email already sent, skipping');
      }
    } catch (err: any) {
      console.error('[Profile] Onboarding status error:', err?.response?.status, err?.response?.data || err?.message);
      setOnboardingStatus(null);
    } finally {
      setOnboardingLoaded(true);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file) return; e.target.value = '';
    setUploading(true); setImageMessage(null);
    try { await uploadProfileImage(file); await loadProfile(); setImageMessage({ type: 'success', text: 'Profile image updated' }); }
    catch (err: any) { setImageMessage({ type: 'error', text: err?.response?.data?.message || 'Failed to upload' }); }
    finally { setUploading(false); }
  };

  const handleRemoveImage = async () => {
    if (!confirm('Remove your profile image?')) return;
    setRemoving(true); setImageMessage(null);
    try { await removeProfileImage(); await loadProfile(); setImageMessage({ type: 'success', text: 'Profile image removed' }); }
    catch (err: any) { setImageMessage({ type: 'error', text: err?.response?.data?.message || 'Failed to remove' }); }
    finally { setRemoving(false); }
  };

  const handleSavePersonal = async () => {
    setSavingPersonal(true); setSaveMessage(null);
    try { await updatePersonalInfo(personalForm); await loadProfile(); setEditingPersonal(false); setSaveMessage({ type: 'success', text: 'Personal info updated' }); }
    catch (err: any) { setSaveMessage({ type: 'error', text: err?.response?.data?.message || 'Failed to update' }); }
    finally { setSavingPersonal(false); }
  };

  const handleSaveEmergency = async () => {
    setSavingEmergency(true); setSaveMessage(null);
    try { await updateEmergencyContact(emergencyForm); await loadProfile(); setEditingEmergency(false); setSaveMessage({ type: 'success', text: 'Emergency contact updated' }); }
    catch (err: any) { setSaveMessage({ type: 'error', text: err?.response?.data?.message || 'Failed to update' }); }
    finally { setSavingEmergency(false); }
  };

  const cancelEditPersonal = () => {
    if (profile) setPersonalForm({ phone_number: profile.employee.phone_number || '', address: profile.employee.address || '' });
    setEditingPersonal(false);
  };

  const cancelEditEmergency = () => {
    if (profile) setEmergencyForm({ emergency_contact_name: profile.employee.emergency_contact_name || '', emergency_contact_phone: profile.employee.emergency_contact_phone || '' });
    setEditingEmergency(false);
  };

  const formatDate = (d: string | null | undefined) => {
    if (!d) return '—';
    try { return new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }); } catch { return '—'; }
  };

  const formatDateTime = (d: string | null | undefined) => {
    if (!d) return '—';
    try { return new Date(d).toLocaleString('en-US', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }); } catch { return '—'; }
  };

  const getInitials = () => {
    if (!profile?.employee) return '?';
    return `${profile.employee.first_name?.[0] || ''}${profile.employee.last_name?.[0] || ''}`.toUpperCase();
  };

  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', gap: '10px' }}>
      <Loader2 size={20} style={{ color: '#1d4ed8', animation: 'spin 1s linear infinite' }} />
      <p style={{ margin: 0, fontSize: '13px', fontWeight: '600', color: '#64748b' }}>Loading profile...</p>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );

  if (error) return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', gap: '12px' }}>
      <AlertCircle size={32} style={{ color: '#dc2626' }} />
      <p style={{ margin: 0, fontSize: '13px', fontWeight: '600', color: '#991b1b' }}>{error}</p>
      <button onClick={loadProfile} style={{ padding: '7px 16px', borderRadius: '6px', backgroundColor: '#0a0f1a', color: '#fff', fontSize: '12px', fontWeight: '700', border: 'none', cursor: 'pointer' }}>Retry</button>
    </div>
  );

  if (!profile) return null;

  const { user, employee, organizationChain } = profile;
  const supervisor = employee.employees;
  const hasImage = !!employee.profile_image_url;

  const showWelcomeTab = onboardingLoaded && onboardingStatus?.shouldShowWelcome && !onboardingStatus?.hasActiveOnboarding;
  const showOnboardingTab = onboardingLoaded && onboardingStatus?.hasActiveOnboarding && !!onboardingStatus?.onboarding;

  const tabs: { key: TabType; label: string; icon: any; badge?: number }[] = [];

  if (showOnboardingTab && onboardingStatus?.onboarding) {
    tabs.push({
      key: 'onboarding', label: 'Onboarding', icon: Rocket,
      badge: onboardingStatus.onboarding.dueReviewsCount > 0 ? onboardingStatus.onboarding.dueReviewsCount : undefined,
    });
  } else if (showWelcomeTab) {
    tabs.push({ key: 'welcome', label: 'Welcome', icon: Sparkles });
  }

  tabs.push({ key: 'profile', label: 'Profile', icon: User });

  const showTabs = tabs.length > 1;

  const card: React.CSSProperties = { backgroundColor: '#ffffff', borderRadius: '10px', border: '1px solid #e2e8f0', boxShadow: '0 1px 2px rgba(0,0,0,0.04)', overflow: 'hidden' };
  const secHeader: React.CSSProperties = { padding: '12px 16px', borderBottom: '1px solid #f1f5f9', backgroundColor: '#f8fafc', display: 'flex', alignItems: 'center', gap: '8px' };
  const secTitle: React.CSSProperties = { fontSize: '12px', fontWeight: '700', color: '#0f172a', margin: 0, letterSpacing: '-0.01em' };
  const fRow: React.CSSProperties = { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '9px 0', borderBottom: '1px solid #f8fafc', gap: '12px' };
  const fLabel: React.CSSProperties = { fontSize: '11px', fontWeight: '600', color: '#64748b', display: 'flex', alignItems: 'center', gap: '5px', flexShrink: 0 };
  const fValue: React.CSSProperties = { fontSize: '12px', fontWeight: '600', color: '#1f2937', textAlign: 'right', wordBreak: 'break-word' };
  const inputStyle: React.CSSProperties = { padding: '6px 8px', borderRadius: '6px', border: '1px solid #d1d5db', fontSize: '12px', fontWeight: '500', color: '#1f2937', outline: 'none', boxSizing: 'border-box', backgroundColor: '#fff', maxWidth: '180px', textAlign: 'right', width: '100%' };
  const editBtnBase: React.CSSProperties = { display: 'flex', alignItems: 'center', gap: '3px', padding: '4px 8px', borderRadius: '5px', fontSize: '10px', fontWeight: '600', cursor: 'pointer', transition: 'all 0.15s ease', border: '1px solid #e2e8f0', backgroundColor: '#fff', color: '#64748b' };
  const badgeStyle = (bg: string, color: string): React.CSSProperties => ({ display: 'inline-flex', alignItems: 'center', gap: '3px', padding: '2px 7px', borderRadius: '4px', backgroundColor: bg, color: color, fontSize: '10px', fontWeight: '700' });

  const renderOrgNode = (node: OrgChainNode, idx: number, total: number) => {
    const isFirst = idx === 0; const isLast = idx === total - 1;
    const isPosition = node.isPositionNode; const isDept = node.isEmployeeNode;
    let dotColor = '#cbd5e1'; let dotSize = 7; let cardBg = '#fff'; let cardBorder = '#f1f5f9';
    let nameColor = '#1f2937'; let typeColor = '#94a3b8';
    if (isFirst) { dotColor = '#0f172a'; dotSize = 8; cardBg = '#f8fafc'; cardBorder = '#e2e8f0'; }
    if (isDept) { dotColor = '#1d4ed8'; dotSize = 9; cardBg = '#f0f7ff'; cardBorder = '#dbeafe'; nameColor = '#1e40af'; typeColor = '#1d4ed8'; }
    if (isPosition) { dotColor = '#1d4ed8'; dotSize = 10; cardBg = '#eff6ff'; cardBorder = '#bfdbfe'; nameColor = '#1e3a8a'; typeColor = '#1d4ed8'; }

    return (
      <div key={node.id}>
        <div style={{ display: 'flex', alignItems: 'stretch', marginLeft: `${idx * 20}px` }}>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '18px', flexShrink: 0, position: 'relative' }}>
            {!isFirst && <div style={{ position: 'absolute', top: 0, left: '50%', transform: 'translateX(-50%)', width: '1px', height: '14px', backgroundColor: '#e2e8f0' }} />}
            <div style={{ marginTop: !isFirst ? '14px' : '10px', width: `${dotSize}px`, height: `${dotSize}px`, borderRadius: '50%', backgroundColor: dotColor, border: isPosition ? '2px solid #93c5fd' : isDept ? '2px solid #bfdbfe' : '1px solid #e2e8f0', flexShrink: 0, zIndex: 2, boxShadow: isPosition ? '0 0 0 3px rgba(29,78,216,0.06)' : 'none' }} />
            {!isLast && <div style={{ width: '1px', flex: 1, backgroundColor: '#e2e8f0' }} />}
          </div>
          <div style={{ flex: 1, padding: '6px 0 6px 8px' }}>
            <div style={{ padding: '8px 12px', borderRadius: '6px', backgroundColor: cardBg, border: `1px solid ${cardBorder}`, position: 'relative' }}>
              <div style={{ position: 'absolute', left: '-8px', top: '50%', transform: 'translateY(-50%)', width: '8px', height: '1px', backgroundColor: '#e2e8f0' }} />
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
                <div style={{ flex: 1, minWidth: '120px' }}>
                  <p style={{ margin: '0 0 1px', fontSize: '9px', fontWeight: '700', color: typeColor, textTransform: 'uppercase', letterSpacing: '0.06em' }}>{node.nodeType.name}</p>
                  <p style={{ margin: 0, fontSize: isPosition ? '12px' : '11px', fontWeight: '700', color: nameColor, lineHeight: 1.3 }}>{node.name}</p>
                  {isPosition && node.employeeName && <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginTop: '2px' }}><User size={9} color="#94a3b8" /><p style={{ margin: 0, fontSize: '10px', color: '#64748b', fontWeight: '500' }}>{node.employeeName}</p></div>}
                  {!isPosition && node.description && <p style={{ margin: '1px 0 0', fontSize: '10px', color: '#94a3b8' }}>{node.description}</p>}
                  {isPosition && node.gradeLevel && <div style={{ display: 'flex', alignItems: 'center', gap: '3px', marginTop: '1px' }}><Star size={8} color="#94a3b8" /><p style={{ margin: 0, fontSize: '9px', color: '#94a3b8' }}>Grade: {node.gradeLevel}</p></div>}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '2px' }}>
                  {isPosition && <span style={{ ...badgeStyle('#dbeafe', '#1d4ed8'), fontSize: '8px', padding: '1px 6px' }}><MapPin size={7} /> You Are Here</span>}
                  {isDept && !isPosition && <span style={{ ...badgeStyle('#eff6ff', '#2563eb'), fontSize: '8px', padding: '1px 6px' }}>Your Dept</span>}
                  {isPosition && node.isManagerial && <span style={{ ...badgeStyle('#fef3c7', '#92400e'), fontSize: '8px', padding: '1px 5px' }}>Managerial</span>}
                  {node.code && <span style={{ padding: '1px 5px', borderRadius: '3px', backgroundColor: '#f8fafc', fontSize: '8px', fontWeight: '600', color: '#94a3b8', fontFamily: 'monospace' }}>{node.code}</span>}
                  <div style={{ display: 'flex', gap: '4px' }}>
                    {node.siblingCount > 0 && <span style={{ fontSize: '8px', color: '#94a3b8', display: 'flex', alignItems: 'center', gap: '2px' }}><Users size={7} /> +{node.siblingCount}</span>}
                    {node.childCount > 0 && <span style={{ fontSize: '8px', color: '#94a3b8', display: 'flex', alignItems: 'center', gap: '2px' }}><ChevronDown size={7} /> {node.childCount}</span>}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', maxWidth: '880px', margin: '0 auto', padding: '0 20px' }}>
      <div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '4px' }}>
          <button onClick={() => router.back()} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '28px', height: '28px', borderRadius: '6px', border: '1px solid #e2e8f0', backgroundColor: '#fff', cursor: 'pointer' }} onMouseEnter={(e) => { e.currentTarget.style.borderColor = '#cbd5e1'; e.currentTarget.style.backgroundColor = '#f8fafc'; }} onMouseLeave={(e) => { e.currentTarget.style.borderColor = '#e2e8f0'; e.currentTarget.style.backgroundColor = '#fff'; }}>
            <ArrowLeft size={14} color="#64748b" />
          </button>
          <h1 style={{ fontSize: '22px', fontWeight: '800', color: '#0a0f1a', margin: 0, letterSpacing: '-0.02em' }}>My Profile</h1>
        </div>
        <p style={{ fontSize: '13px', color: '#64748b', margin: 0, fontWeight: '500' }}>View and manage your personal information</p>
      </div>

      {showTabs && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '4px', padding: '4px', backgroundColor: '#f1f5f9', borderRadius: '8px', width: 'fit-content' }}>
          {tabs.map(tab => {
            const isActive = activeTab === tab.key;
            return (
              <button key={tab.key} onClick={() => setActiveTab(tab.key)} style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '7px 14px', borderRadius: '6px', fontSize: '12px', fontWeight: '700', border: 'none', cursor: 'pointer', transition: 'all 0.15s', backgroundColor: isActive ? '#0a0f1a' : 'transparent', color: isActive ? '#fff' : '#64748b' }} onMouseEnter={(e) => { if (!isActive) e.currentTarget.style.backgroundColor = '#e2e8f0'; }} onMouseLeave={(e) => { if (!isActive) e.currentTarget.style.backgroundColor = isActive ? '#0a0f1a' : 'transparent'; }}>
                <tab.icon size={14} />
                {tab.label}
                {tab.badge && tab.badge > 0 && <span style={{ padding: '1px 5px', borderRadius: '8px', fontSize: '9px', fontWeight: '700', backgroundColor: isActive ? 'rgba(255,255,255,0.2)' : '#fef3c7', color: isActive ? '#fff' : '#92400e' }}>{tab.badge}</span>}
              </button>
            );
          })}
        </div>
      )}

      {saveMessage && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 12px', borderRadius: '6px', backgroundColor: saveMessage.type === 'success' ? '#f0fdf4' : '#fef2f2', border: `1px solid ${saveMessage.type === 'success' ? '#bbf7d0' : '#fecaca'}` }}>
          {saveMessage.type === 'success' ? <CheckCircle size={12} color="#16a34a" /> : <AlertCircle size={12} color="#dc2626" />}
          <span style={{ fontSize: '11px', fontWeight: '600', color: saveMessage.type === 'success' ? '#166534' : '#991b1b' }}>{saveMessage.text}</span>
        </div>
      )}

      {activeTab === 'welcome' && showWelcomeTab && (
        <WelcomeSection userName={employee.full_name || `${employee.first_name} ${employee.last_name}`} hasOnboarding={false} />
      )}

      {activeTab === 'onboarding' && showOnboardingTab && onboardingStatus?.onboarding && (
        <>
          {onboardingStatus.shouldShowWelcome && (
            <WelcomeSection userName={employee.full_name || `${employee.first_name} ${employee.last_name}`} hasOnboarding={true} onboardingProgramName={onboardingStatus.onboarding.programName} />
          )}
          <MyOnboardingSection onboardingId={onboardingStatus.onboarding.id} />
        </>
      )}

      {(activeTab === 'profile' || !showTabs) && (
        <>
          <div style={card}>
            <div style={{ padding: '20px', display: 'flex', alignItems: 'flex-start', gap: '18px', flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
                <div style={{ position: 'relative', width: '80px', height: '80px', borderRadius: '14px', overflow: 'hidden', border: '2px solid #e2e8f0', backgroundColor: '#eff6ff', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  {hasImage ? <img src={getProfileImageUrl(employee.profile_image_url!)} alt="Profile" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <span style={{ fontSize: '24px', fontWeight: '800', color: '#1d4ed8' }}>{getInitials()}</span>}
                  <button onClick={() => fileInputRef.current?.click()} disabled={uploading} style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: '26px', backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', border: 'none', cursor: uploading ? 'not-allowed' : 'pointer', borderRadius: '0 0 12px 12px' }}>
                    {uploading ? <Loader2 size={11} color="#fff" style={{ animation: 'spin 1s linear infinite' }} /> : <Camera size={11} color="#fff" />}
                  </button>
                </div>
                {hasImage && <button onClick={handleRemoveImage} disabled={removing} style={{ display: 'flex', alignItems: 'center', gap: '3px', padding: '2px 7px', borderRadius: '4px', backgroundColor: '#fef2f2', border: '1px solid #fecaca', color: '#dc2626', fontSize: '9px', fontWeight: '600', cursor: removing ? 'not-allowed' : 'pointer', opacity: removing ? 0.6 : 1 }}>{removing ? <Loader2 size={8} style={{ animation: 'spin 1s linear infinite' }} /> : <Trash2 size={8} />} Remove</button>}
                <input ref={fileInputRef} type="file" accept="image/jpeg,image/png,image/webp" style={{ display: 'none' }} onChange={handleImageUpload} />
              </div>
              <div style={{ flex: 1, minWidth: '220px' }}>
                <h2 style={{ fontSize: '18px', fontWeight: '800', color: '#0a0f1a', margin: '0 0 2px', letterSpacing: '-0.02em' }}>{employee.full_name || `${employee.first_name} ${employee.last_name}`}</h2>
                <p style={{ fontSize: '12px', color: '#64748b', margin: '0 0 10px', fontWeight: '500' }}>{employee.positions?.title || '—'}</p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px', marginBottom: '12px' }}>
                  <span style={badgeStyle('#eff6ff', '#2563eb')}><Hash size={8} /> {employee.employee_code}</span>
                  <span style={badgeStyle(employee.is_active ? '#f0fdf4' : '#fef2f2', employee.is_active ? '#166534' : '#991b1b')}><UserCheck size={8} /> {employee.employee_statuses?.name || (employee.is_active ? 'Active' : 'Inactive')}</span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  {employee.email && <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}><Mail size={11} color="#94a3b8" /><span style={{ fontSize: '11px', color: '#64748b', fontWeight: '500' }}>{employee.email}</span></div>}
                  {employee.phone_number && <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}><Phone size={11} color="#94a3b8" /><span style={{ fontSize: '11px', color: '#64748b', fontWeight: '500' }}>{employee.phone_number}</span></div>}
                  {employee.address && <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}><MapPin size={11} color="#94a3b8" /><span style={{ fontSize: '11px', color: '#64748b', fontWeight: '500' }}>{employee.address}</span></div>}
                </div>
              </div>
            </div>
            {imageMessage && <div style={{ margin: '0 20px 14px', display: 'flex', alignItems: 'center', gap: '6px', padding: '7px 10px', borderRadius: '5px', backgroundColor: imageMessage.type === 'success' ? '#f0fdf4' : '#fef2f2', border: `1px solid ${imageMessage.type === 'success' ? '#bbf7d0' : '#fecaca'}` }}>{imageMessage.type === 'success' ? <CheckCircle size={11} color="#16a34a" /> : <AlertCircle size={11} color="#dc2626" />}<span style={{ fontSize: '10px', fontWeight: '600', color: imageMessage.type === 'success' ? '#166534' : '#991b1b' }}>{imageMessage.text}</span></div>}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
            <div style={card}>
              <div style={secHeader}><User size={14} color="#1d4ed8" /><h3 style={secTitle}>Personal Information</h3><div style={{ marginLeft: 'auto', display: 'flex', gap: '4px' }}>{!editingPersonal ? <button onClick={() => setEditingPersonal(true)} style={editBtnBase} onMouseEnter={(e) => { e.currentTarget.style.borderColor = '#cbd5e1'; }} onMouseLeave={(e) => { e.currentTarget.style.borderColor = '#e2e8f0'; }}><Edit3 size={10} /> Edit</button> : <><button onClick={cancelEditPersonal} style={{ ...editBtnBase, color: '#dc2626', borderColor: '#fecaca' }}><X size={10} /> Cancel</button><button onClick={handleSavePersonal} disabled={savingPersonal} style={{ ...editBtnBase, backgroundColor: '#0a0f1a', color: '#fff', borderColor: '#0a0f1a' }}>{savingPersonal ? <Loader2 size={10} style={{ animation: 'spin 1s linear infinite' }} /> : <Save size={10} />} Save</button></>}</div></div>
              <div style={{ padding: '10px 16px' }}>
                {[{ icon: User, label: 'First Name', value: employee.first_name }, { icon: User, label: 'Middle Name', value: employee.middle_name }, { icon: User, label: 'Last Name', value: employee.last_name }, { icon: User, label: 'Gender', value: employee.gender }, { icon: Calendar, label: 'Date of Birth', value: formatDate(employee.birth_date) }, { icon: CreditCard, label: 'National ID', value: employee.national_id }].map((f) => <div key={f.label} style={fRow}><span style={fLabel}><f.icon size={10} /> {f.label}</span><span style={fValue}>{f.value || '—'}</span></div>)}
                <div style={fRow}><span style={fLabel}><Phone size={10} /> Phone Number</span>{editingPersonal ? <input value={personalForm.phone_number} onChange={(e) => setPersonalForm({ ...personalForm, phone_number: e.target.value })} placeholder="Phone" style={inputStyle} onFocus={(e) => { e.currentTarget.style.borderColor = '#1d4ed8'; }} onBlur={(e) => { e.currentTarget.style.borderColor = '#d1d5db'; }} /> : <span style={fValue}>{employee.phone_number || '—'}</span>}</div>
                <div style={{ ...fRow, borderBottom: 'none' }}><span style={fLabel}><MapPin size={10} /> Address</span>{editingPersonal ? <input value={personalForm.address} onChange={(e) => setPersonalForm({ ...personalForm, address: e.target.value })} placeholder="Address" style={{ ...inputStyle, maxWidth: '200px' }} onFocus={(e) => { e.currentTarget.style.borderColor = '#1d4ed8'; }} onBlur={(e) => { e.currentTarget.style.borderColor = '#d1d5db'; }} /> : <span style={fValue}>{employee.address || '—'}</span>}</div>
              </div>
            </div>
            <div style={card}>
              <div style={secHeader}><Briefcase size={14} color="#1d4ed8" /><h3 style={secTitle}>Employment Details</h3></div>
              <div style={{ padding: '10px 16px' }}>
                {[{ icon: Hash, label: 'Employee Code', value: employee.employee_code, mono: true }, ...(employee.manual_employee_code ? [{ icon: Hash, label: 'Manual Code', value: employee.manual_employee_code, mono: true }] : []), { icon: Briefcase, label: 'Position', value: employee.positions?.title }, { icon: Shield, label: 'Grade Level', value: employee.positions?.grade_level }, { icon: Calendar, label: 'Hire Date', value: formatDate(employee.hire_date) }, { icon: Briefcase, label: 'Hire Type', value: employee.hire_type }, { icon: CreditCard, label: 'TIN Number', value: employee.tin_number }, { icon: CreditCard, label: 'Pension Number', value: employee.pension_number }].map((f: any, i, arr) => <div key={f.label} style={{ ...fRow, borderBottom: i === arr.length - 1 ? 'none' : '1px solid #f8fafc' }}><span style={fLabel}><f.icon size={10} /> {f.label}</span><span style={{ ...fValue, ...(f.mono ? { fontFamily: 'monospace', fontSize: '11px' } : {}) }}>{f.value || '—'}</span></div>)}
              </div>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
            <div style={card}>
              <div style={secHeader}><Heart size={14} color="#dc2626" /><h3 style={secTitle}>Emergency Contact</h3><div style={{ marginLeft: 'auto', display: 'flex', gap: '4px' }}>{!editingEmergency ? <button onClick={() => setEditingEmergency(true)} style={editBtnBase} onMouseEnter={(e) => { e.currentTarget.style.borderColor = '#cbd5e1'; }} onMouseLeave={(e) => { e.currentTarget.style.borderColor = '#e2e8f0'; }}><Edit3 size={10} /> Edit</button> : <><button onClick={cancelEditEmergency} style={{ ...editBtnBase, color: '#dc2626', borderColor: '#fecaca' }}><X size={10} /> Cancel</button><button onClick={handleSaveEmergency} disabled={savingEmergency} style={{ ...editBtnBase, backgroundColor: '#0a0f1a', color: '#fff', borderColor: '#0a0f1a' }}>{savingEmergency ? <Loader2 size={10} style={{ animation: 'spin 1s linear infinite' }} /> : <Save size={10} />} Save</button></>}</div></div>
              <div style={{ padding: '10px 16px' }}>
                <div style={fRow}><span style={fLabel}><User size={10} /> Contact Name</span>{editingEmergency ? <input value={emergencyForm.emergency_contact_name} onChange={(e) => setEmergencyForm({ ...emergencyForm, emergency_contact_name: e.target.value })} placeholder="Name" style={inputStyle} onFocus={(e) => { e.currentTarget.style.borderColor = '#1d4ed8'; }} onBlur={(e) => { e.currentTarget.style.borderColor = '#d1d5db'; }} /> : <span style={fValue}>{employee.emergency_contact_name || '—'}</span>}</div>
                <div style={{ ...fRow, borderBottom: 'none' }}><span style={fLabel}><Phone size={10} /> Contact Phone</span>{editingEmergency ? <input value={emergencyForm.emergency_contact_phone} onChange={(e) => setEmergencyForm({ ...emergencyForm, emergency_contact_phone: e.target.value })} placeholder="Phone" style={inputStyle} onFocus={(e) => { e.currentTarget.style.borderColor = '#1d4ed8'; }} onBlur={(e) => { e.currentTarget.style.borderColor = '#d1d5db'; }} /> : <span style={fValue}>{employee.emergency_contact_phone || '—'}</span>}</div>
              </div>
            </div>
            <div style={card}>
              <div style={secHeader}><UserCheck size={14} color="#16a34a" /><h3 style={secTitle}>Supervisor</h3></div>
              <div style={{ padding: '10px 16px' }}>
                {supervisor ? [{ icon: User, label: 'Name', value: supervisor.full_name }, { icon: Briefcase, label: 'Position', value: supervisor.positions?.title }, { icon: Mail, label: 'Email', value: supervisor.email }, { icon: Phone, label: 'Phone', value: supervisor.phone_number }].map((f, i, arr) => <div key={f.label} style={{ ...fRow, borderBottom: i === arr.length - 1 ? 'none' : '1px solid #f8fafc' }}><span style={fLabel}><f.icon size={10} /> {f.label}</span><span style={fValue}>{f.value || '—'}</span></div>) : <p style={{ margin: 0, fontSize: '11px', color: '#94a3b8', fontStyle: 'italic', padding: '8px 0' }}>No supervisor assigned</p>}
              </div>
            </div>
          </div>

          <div style={card}>
            <div style={secHeader}><Building2 size={14} color="#1d4ed8" /><h3 style={secTitle}>Organization Structure</h3><span style={{ marginLeft: 'auto', fontSize: '9px', fontWeight: '600', color: '#94a3b8' }}>{organizationChain.length} level{organizationChain.length !== 1 ? 's' : ''}</span></div>
            <div style={{ padding: '14px 16px' }}>
              {organizationChain.length > 0 ? <div style={{ display: 'flex', flexDirection: 'column' }}>{organizationChain.map((node, idx) => renderOrgNode(node, idx, organizationChain.length))}</div> : <p style={{ margin: 0, fontSize: '11px', color: '#94a3b8', fontStyle: 'italic', textAlign: 'center', padding: '14px 0' }}>No organization structure available</p>}
            </div>
          </div>

          <div style={card}>
            <div style={secHeader}><Clock size={14} color="#64748b" /><h3 style={secTitle}>Account Information</h3></div>
            <div style={{ padding: '12px 16px', display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '14px' }}>
              {[{ label: 'Username', value: user.username, mono: true }, { label: 'Last Login', value: formatDateTime(user.lastLoginAt) }, { label: 'Account Created', value: formatDate(user.createdAt) }].map((f: any) => <div key={f.label}><p style={{ margin: '0 0 2px', fontSize: '9px', fontWeight: '700', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{f.label}</p><p style={{ margin: 0, fontSize: '11px', fontWeight: '600', color: '#1f2937', ...(f.mono ? { fontFamily: 'monospace' } : {}) }}>{f.value}</p></div>)}
            </div>
          </div>

          {onboardingStatus?.completedOnboardingsCount && onboardingStatus.completedOnboardingsCount > 0 && (
            <button onClick={() => router.push('/dashboard/user/onboarding-archives')} style={{ width: '100%', padding: '16px', backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', textAlign: 'left', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'space-between', transition: 'background-color 0.15s' }} onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#f1f5f9'; }} onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#f8fafc'; }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{ width: '40px', height: '40px', borderRadius: '8px', backgroundColor: '#e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><ListChecks size={18} color="#475569" /></div>
                <div><p style={{ margin: 0, fontSize: '13px', fontWeight: '600', color: '#0f172a' }}>Completed Onboardings</p><p style={{ margin: '2px 0 0', fontSize: '11px', color: '#64748b' }}>{onboardingStatus.completedOnboardingsCount} archived</p></div>
              </div>
              <ChevronDown size={16} color="#94a3b8" style={{ transform: 'rotate(-90deg)' }} />
            </button>
          )}
        </>
      )}

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}