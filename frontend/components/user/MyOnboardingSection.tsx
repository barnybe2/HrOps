'use client';

import { useState, useEffect } from 'react';
import {
  Loader2, AlertCircle, CheckCircle2, Clock, User,
  ListChecks, FileText, ChevronRight, AlertTriangle, PlayCircle,
  Calendar, Target, ClipboardList, RefreshCw, Upload, ArrowRight,
  XCircle, FileQuestion, CheckCircle, UploadCloud, ShieldCheck,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import {
  getMyOnboardingDetails,
  getMyDueReviews,
  type OnboardingDetailsResponse,
  type DueReview,
} from '@/services/user-onboarding.service';
import OnboardingTaskCard from './OnboardingTaskCard';
import ReviewQuestionsModal from './ReviewQuestionsModal';

interface Props {
  onboardingId: string;
}

interface RequiredDocumentInfo {
  id: string;
  documentTypeId: string;
  documentTypeName: string;
  documentTypeCode: string;
  isMandatory: boolean;
  dueAfterDays: number;
  dueDate: string | null;
  remarks: string | null;
  status: string;
  employeeDocumentId: string | null;
  verifiedAt: string | null;
  verificationRemarks: string | null;
}

// ==============================================
// Status helpers — match EXACT DB check constraint values:
// PENDING | UPLOADED | UNDER_REVIEW | APPROVED | REJECTED | WAIVED
// ==============================================
const isApprovedStatus = (status: string): boolean => {
  return status === 'APPROVED';
};

const isUploadedStatus = (status: string): boolean => {
  return status === 'UPLOADED' || status === 'UNDER_REVIEW';
};

const isRejectedStatus = (status: string): boolean => {
  return status === 'REJECTED';
};

const isPendingStatus = (status: string): boolean => {
  return !status || status === 'PENDING';
};

const isWaivedStatus = (status: string): boolean => {
  return status === 'WAIVED';
};

export default function MyOnboardingSection({ onboardingId }: Props) {
  const router = useRouter();
  const [details, setDetails] = useState<OnboardingDetailsResponse | null>(null);
  const [reviews, setReviews] = useState<DueReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedReview, setSelectedReview] = useState<DueReview | null>(null);
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'tasks' | 'reviews' | 'documents'>('tasks');

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [detailsData, reviewsData] = await Promise.all([
        getMyOnboardingDetails(),
        getMyDueReviews(),
      ]);
      setDetails(detailsData);
      setReviews(reviewsData);
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to load onboarding data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [onboardingId]);

  const handleReviewClick = (review: DueReview) => {
    setSelectedReview(review);
    setReviewModalOpen(true);
  };

  const handleReviewSuccess = () => {
    setReviewModalOpen(false);
    setSelectedReview(null);
    loadData();
  };

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const getDaysRemaining = (targetDate: string | null) => {
    if (!targetDate) return null;
    return Math.ceil(
      (new Date(targetDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24),
    );
  };

  const getDocumentStatusConfig = (status: string) => {
    if (isApprovedStatus(status)) {
      return {
        label: 'Approved',
        color: '#16a34a',
        bgColor: '#f0fdf4',
        borderColor: '#bbf7d0',
        icon: CheckCircle,
      };
    }
    if (isUploadedStatus(status)) {
      return {
        label: status === 'UNDER_REVIEW' ? 'Under Review' : 'Uploaded - Pending Review',
        color: '#2563eb',
        bgColor: '#eff6ff',
        borderColor: '#bfdbfe',
        icon: UploadCloud,
      };
    }
    if (isRejectedStatus(status)) {
      return {
        label: 'Rejected - Re-upload Required',
        color: '#dc2626',
        bgColor: '#fef2f2',
        borderColor: '#fecaca',
        icon: XCircle,
      };
    }
    if (isWaivedStatus(status)) {
      return {
        label: 'Waived',
        color: '#6b7280',
        bgColor: '#f9fafb',
        borderColor: '#e5e7eb',
        icon: ShieldCheck,
      };
    }
    // PENDING = not uploaded yet
    return {
      label: 'Not Uploaded',
      color: '#d97706',
      bgColor: '#fffbeb',
      borderColor: '#fde68a',
      icon: FileQuestion,
    };
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '80px 0', gap: '10px' }}>
        <Loader2 size={20} style={{ color: '#1d4ed8', animation: 'spin 1s linear infinite' }} />
        <span style={{ fontSize: '13px', fontWeight: '600', color: '#64748b' }}>Loading onboarding details...</span>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '80px 0', gap: '12px' }}>
        <AlertCircle size={32} style={{ color: '#dc2626' }} />
        <p style={{ margin: 0, fontSize: '13px', fontWeight: '600', color: '#991b1b' }}>{error}</p>
        <button onClick={loadData} style={{ padding: '7px 16px', borderRadius: '6px', backgroundColor: '#0a0f1a', color: '#fff', fontSize: '12px', fontWeight: '700', border: 'none', cursor: 'pointer' }}>Retry</button>
      </div>
    );
  }

  if (!details) return null;

  const { onboarding, tasks, progress, documents } = details;
  const daysRemaining = getDaysRemaining(onboarding.targetCompletionDate);
  const completedTasks = tasks.filter(
    (t) => t.status === 'COMPLETED' || t.status === 'SKIPPED',
  );
  const pendingTasks = tasks.filter(
    (t) => t.status !== 'COMPLETED' && t.status !== 'SKIPPED',
  );
  const blockedTasks = tasks.filter((t) => t.isBlocked);

  const requiredDocuments: RequiredDocumentInfo[] = (documents as any).requiredDocuments || [];
  const allRequiredApproved: boolean = (documents as any).allRequiredApproved || false;

  // Count documents using exact DB constraint values
  const approvedDocCount = requiredDocuments.filter(d => isApprovedStatus(d.status)).length;
  const uploadedDocCount = requiredDocuments.filter(d => isUploadedStatus(d.status)).length;
  const pendingDocCount = requiredDocuments.filter(d => isPendingStatus(d.status)).length;
  const rejectedDocCount = requiredDocuments.filter(d => isRejectedStatus(d.status)).length;
  const actionRequiredCount = pendingDocCount + rejectedDocCount;

  const statItems = [
    {
      label: 'Progress',
      value: `${progress.percentage}%`,
      icon: Target,
      color: progress.percentage >= 100 ? '#16a34a' : '#1d4ed8',
    },
    {
      label: 'Tasks',
      value: `${progress.completedTasks}/${progress.totalTasks}`,
      icon: ListChecks,
      color: '#7c3aed',
    },
    {
      label: 'Days Left',
      value:
        daysRemaining !== null
          ? daysRemaining < 0
            ? 'Overdue'
            : `${daysRemaining}`
          : '—',
      icon: Calendar,
      color:
        daysRemaining !== null && daysRemaining < 0 ? '#dc2626' : '#475569',
    },
    {
      label: 'Reviews Due',
      value: `${reviews.length}`,
      icon: FileText,
      color: reviews.length > 0 ? '#d97706' : '#475569',
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div style={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '10px', boxShadow: '0 1px 2px rgba(0,0,0,0.04)', overflow: 'hidden' }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid #f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{ width: '40px', height: '40px', borderRadius: '10px', backgroundColor: '#ede9fe', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <ListChecks size={20} style={{ color: '#7c3aed' }} />
            </div>
            <div>
              <h2 style={{ margin: 0, fontSize: '15px', fontWeight: '800', color: '#0a0f1a', letterSpacing: '-0.01em' }}>{onboarding.program.name}</h2>
              {onboarding.program.description && (
                <p style={{ margin: '2px 0 0', fontSize: '12px', color: '#64748b' }}>
                  {onboarding.program.description}
                </p>
              )}
            </div>
          </div>
          <button
            onClick={loadData}
            style={{ width: '32px', height: '32px', borderRadius: '8px', border: '1px solid #e2e8f0', backgroundColor: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', transition: 'all 0.15s' }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = '#f8fafc';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = '#fff';
            }}
            title="Refresh"
          >
            <RefreshCw size={14} style={{ color: '#64748b' }} />
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0', borderBottom: '1px solid #f1f5f9' }}>
          {statItems.map((item, idx) => (
            <div
              key={item.label}
              style={{
                padding: '16px 20px',
                borderRight: idx < 3 ? '1px solid #f1f5f9' : 'none',
                textAlign: 'center',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '5px', marginBottom: '6px' }}>
                <item.icon size={12} style={{ color: '#94a3b8' }} />
                <span style={{ fontSize: '10px', fontWeight: '700', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  {item.label}
                </span>
              </div>
              <p style={{ margin: 0, fontSize: '20px', fontWeight: '800', color: item.color, letterSpacing: '-0.02em' }}>
                {item.value}
              </p>
            </div>
          ))}
        </div>

        <div style={{ padding: '14px 20px', display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ flex: 1, height: '8px', backgroundColor: '#f1f5f9', borderRadius: '4px', overflow: 'hidden' }}>
            <div
              style={{
                width: `${progress.percentage}%`,
                height: '100%',
                backgroundColor:
                  progress.percentage >= 100 ? '#16a34a' : '#1d4ed8',
                borderRadius: '4px',
                transition: 'width 0.5s ease',
              }}
            />
          </div>
          <span style={{ fontSize: '11px', fontWeight: '700', color: progress.percentage >= 100 ? '#16a34a' : '#1d4ed8', flexShrink: 0 }}>
            {progress.percentage}%
          </span>
        </div>

        {onboarding.coordinator && (
          <div style={{ padding: '12px 20px', borderTop: '1px solid #f1f5f9', backgroundColor: '#f8fafc', display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ width: '32px', height: '32px', borderRadius: '8px', backgroundColor: '#dbeafe', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <User size={14} style={{ color: '#2563eb' }} />
            </div>
            <div>
              <p style={{ margin: 0, fontSize: '10px', color: '#94a3b8', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Your Coordinator
              </p>
              <p style={{ margin: 0, fontSize: '12px', fontWeight: '600', color: '#0f172a' }}>
                {onboarding.coordinator.name}
                {onboarding.coordinator.email && (
                  <span style={{ color: '#64748b', fontWeight: '400' }}>
                    {' '}
                    · {onboarding.coordinator.email}
                  </span>
                )}
              </p>
            </div>
          </div>
        )}
      </div>

      <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', padding: '14px 16px', backgroundColor: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: '8px' }}>
        <Upload size={16} style={{ color: '#2563eb', flexShrink: 0, marginTop: '1px' }} />
        <div style={{ flex: 1 }}>
          <p style={{ margin: '0 0 2px', fontSize: '12px', fontWeight: '700', color: '#1e40af' }}>
            Need to upload onboarding documents?
          </p>
          <p style={{ margin: 0, fontSize: '11px', color: '#1d4ed8', lineHeight: 1.5 }}>
            Use the document upload page to submit the files requested by HR. Uploaded files will automatically sync with your onboarding document requirements.
          </p>
        </div>
        <button
          type="button"
          onClick={() => router.push('/dashboard/user/documents')}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
            padding: '7px 12px',
            borderRadius: '6px',
            border: 'none',
            backgroundColor: '#0a0f1a',
            color: '#fff',
            fontSize: '11px',
            fontWeight: '700',
            cursor: 'pointer',
            flexShrink: 0,
          }}
        >
          Upload
          <ArrowRight size={12} />
        </button>
      </div>

      <div style={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '10px', boxShadow: '0 1px 2px rgba(0,0,0,0.04)', overflow: 'hidden' }}>
        <div style={{ display: 'flex', gap: '4px', padding: '10px 16px', borderBottom: '1px solid #f1f5f9', backgroundColor: '#f8fafc' }}>
          <button
            onClick={() => setActiveTab('tasks')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '7px 14px',
              borderRadius: '6px',
              fontSize: '12px',
              fontWeight: '700',
              border: 'none',
              cursor: 'pointer',
              transition: 'all 0.15s',
              backgroundColor: activeTab === 'tasks' ? '#0a0f1a' : 'transparent',
              color: activeTab === 'tasks' ? '#fff' : '#64748b',
            }}
          >
            <ListChecks size={13} />
            Tasks ({tasks.length})
            {pendingTasks.length > 0 && (
              <span
                style={{
                  padding: '1px 6px',
                  borderRadius: '10px',
                  fontSize: '10px',
                  fontWeight: '700',
                  backgroundColor:
                    activeTab === 'tasks'
                      ? 'rgba(255,255,255,0.2)'
                      : '#dbeafe',
                  color: activeTab === 'tasks' ? '#fff' : '#2563eb',
                }}
              >
                {pendingTasks.length}
              </span>
            )}
          </button>
          <button
            onClick={() => setActiveTab('reviews')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '7px 14px',
              borderRadius: '6px',
              fontSize: '12px',
              fontWeight: '700',
              border: 'none',
              cursor: 'pointer',
              transition: 'all 0.15s',
              backgroundColor: activeTab === 'reviews' ? '#0a0f1a' : 'transparent',
              color: activeTab === 'reviews' ? '#fff' : '#64748b',
            }}
          >
            <ClipboardList size={13} />
            Reviews
            {reviews.length > 0 && (
              <span
                style={{
                  padding: '1px 6px',
                  borderRadius: '10px',
                  fontSize: '10px',
                  fontWeight: '700',
                  backgroundColor:
                    activeTab === 'reviews'
                      ? 'rgba(255,255,255,0.2)'
                      : '#fef3c7',
                  color: activeTab === 'reviews' ? '#fff' : '#92400e',
                }}
              >
                {reviews.length}
              </span>
            )}
          </button>
          <button
            onClick={() => setActiveTab('documents')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '7px 14px',
              borderRadius: '6px',
              fontSize: '12px',
              fontWeight: '700',
              border: 'none',
              cursor: 'pointer',
              transition: 'all 0.15s',
              backgroundColor: activeTab === 'documents' ? '#0a0f1a' : 'transparent',
              color: activeTab === 'documents' ? '#fff' : '#64748b',
            }}
          >
            <FileText size={13} />
            Documents ({requiredDocuments.length})
            {actionRequiredCount > 0 && (
              <span
                style={{
                  padding: '1px 6px',
                  borderRadius: '10px',
                  fontSize: '10px',
                  fontWeight: '700',
                  backgroundColor:
                    activeTab === 'documents'
                      ? 'rgba(255,255,255,0.2)'
                      : rejectedDocCount > 0 ? '#fecaca' : '#fef3c7',
                  color: activeTab === 'documents' ? '#fff' : rejectedDocCount > 0 ? '#dc2626' : '#92400e',
                }}
              >
                {actionRequiredCount}
              </span>
            )}
          </button>
        </div>

        <div style={{ padding: '16px' }}>
          {activeTab === 'tasks' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {blockedTasks.length > 0 && (
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', padding: '14px', backgroundColor: '#fffbeb', border: '1px solid #fde68a', borderRadius: '8px' }}>
                  <AlertTriangle size={16} style={{ color: '#d97706', flexShrink: 0, marginTop: '1px' }} />
                  <div>
                    <p style={{ margin: 0, fontSize: '12px', fontWeight: '600', color: '#92400e' }}>
                      {blockedTasks.length} task{blockedTasks.length > 1 ? 's are' : ' is'} blocked
                    </p>
                    <p style={{ margin: '2px 0 0', fontSize: '11px', color: '#a16207' }}>
                      These tasks depend on prior tasks being completed first.
                    </p>
                  </div>
                </div>
              )}

              {pendingTasks.length > 0 && (
                <div>
                  <p style={{ margin: '0 0 10px', fontSize: '10px', fontWeight: '700', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <PlayCircle size={11} /> Pending Tasks ({pendingTasks.length})
                  </p>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {pendingTasks.map((task, idx) => (
                      <OnboardingTaskCard key={task.id} task={task} index={idx} />
                    ))}
                  </div>
                </div>
              )}

              {completedTasks.length > 0 && (
                <div style={{ marginTop: pendingTasks.length > 0 ? '8px' : '0' }}>
                  <p style={{ margin: '0 0 10px', fontSize: '10px', fontWeight: '700', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <CheckCircle2 size={11} /> Completed ({completedTasks.length})
                  </p>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {completedTasks.map((task, idx) => (
                      <OnboardingTaskCard
                        key={task.id}
                        task={task}
                        index={pendingTasks.length + idx}
                      />
                    ))}
                  </div>
                </div>
              )}

              {tasks.length === 0 && (
                <div style={{ textAlign: 'center', padding: '48px 0' }}>
                  <ListChecks size={36} style={{ color: '#cbd5e1', margin: '0 auto 10px', display: 'block' }} />
                  <p style={{ margin: 0, fontSize: '13px', color: '#94a3b8' }}>
                    No tasks assigned yet
                  </p>
                </div>
              )}
            </div>
          )}

          {activeTab === 'reviews' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {reviews.length > 0 ? (
                reviews.map((review) => {
                  const isOverdue = review.isOverdue;
                  const statusBg = isOverdue
                    ? '#fef2f2'
                    : review.status === 'IN_PROGRESS'
                    ? '#eff6ff'
                    : '#fef3c7';
                  const statusColor = isOverdue
                    ? '#dc2626'
                    : review.status === 'IN_PROGRESS'
                    ? '#1e40af'
                    : '#92400e';
                  const statusLabel = isOverdue
                    ? `Overdue (${review.daysPastDue}d)`
                    : review.status === 'IN_PROGRESS'
                    ? 'In Progress'
                    : 'Not Started';
                  const borderColor = isOverdue ? '#fecaca' : '#e2e8f0';

                  return (
                    <button
                      key={review.id}
                      onClick={() => handleReviewClick(review)}
                      style={{
                        width: '100%',
                        textAlign: 'left',
                        backgroundColor: '#fff',
                        border: `1px solid ${borderColor}`,
                        borderRadius: '8px',
                        padding: '14px 16px',
                        cursor: 'pointer',
                        transition: 'all 0.15s',
                        display: 'flex',
                        alignItems: 'flex-start',
                        justifyContent: 'space-between',
                        gap: '12px',
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.borderColor = isOverdue
                          ? '#f87171'
                          : '#c4b5fd';
                        e.currentTarget.style.boxShadow =
                          '0 1px 3px rgba(0,0,0,0.06)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.borderColor = borderColor;
                        e.currentTarget.style.boxShadow = 'none';
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                        <div style={{ width: '36px', height: '36px', borderRadius: '8px', backgroundColor: isOverdue ? '#fef2f2' : '#f5f3ff', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                          {isOverdue ? (
                            <AlertCircle size={16} style={{ color: '#dc2626' }} />
                          ) : (
                            <FileText size={16} style={{ color: '#7c3aed' }} />
                          )}
                        </div>
                        <div>
                          <p style={{ margin: 0, fontSize: '13px', fontWeight: '600', color: '#0f172a' }}>
                            {review.templateName}
                          </p>
                          {review.templateDescription && (
                            <p style={{ margin: '2px 0 0', fontSize: '11px', color: '#64748b' }}>
                              {review.templateDescription}
                            </p>
                          )}
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: '6px' }}>
                            <span
                              style={{
                                fontSize: '10px',
                                color: isOverdue ? '#dc2626' : '#64748b',
                                fontWeight: isOverdue ? '600' : '400',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '4px',
                              }}
                            >
                              <Clock size={9} /> Due: {formatDate(review.dueDate)}
                            </span>
                            <span style={{ fontSize: '10px', color: '#94a3b8' }}>
                              {review.questions.length} question
                              {review.questions.length !== 1 ? 's' : ''}
                            </span>
                          </div>
                        </div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                        <span
                          style={{
                            fontSize: '10px',
                            fontWeight: '700',
                            padding: '3px 8px',
                            borderRadius: '4px',
                            backgroundColor: statusBg,
                            color: statusColor,
                          }}
                        >
                          {statusLabel}
                        </span>
                        <ChevronRight size={14} style={{ color: '#94a3b8' }} />
                      </div>
                    </button>
                  );
                })
              ) : (
                <div style={{ textAlign: 'center', padding: '48px 0' }}>
                  <CheckCircle2 size={36} style={{ color: '#86efac', margin: '0 auto 10px', display: 'block' }} />
                  <p style={{ margin: 0, fontSize: '13px', fontWeight: '600', color: '#475569' }}>
                    All caught up!
                  </p>
                  <p style={{ margin: '4px 0 0', fontSize: '11px', color: '#94a3b8' }}>
                    No reviews due at the moment
                  </p>
                </div>
              )}
            </div>
          )}

          {activeTab === 'documents' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {/* Success message when all required documents are approved */}
              {allRequiredApproved && requiredDocuments.length > 0 && (
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', padding: '14px', backgroundColor: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: '8px' }}>
                  <CheckCircle size={18} style={{ color: '#16a34a', flexShrink: 0, marginTop: '1px' }} />
                  <div>
                    <p style={{ margin: 0, fontSize: '13px', fontWeight: '700', color: '#166534' }}>
                      All required documents submitted and approved!
                    </p>
                    <p style={{ margin: '4px 0 0', fontSize: '11px', color: '#15803d', lineHeight: 1.5 }}>
                      Congratulations! You have successfully submitted all the necessary onboarding documents and they have been approved by HR.
                    </p>
                  </div>
                </div>
              )}

              {/* Document stats summary */}
              {requiredDocuments.length > 0 && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '8px', marginBottom: '8px' }}>
                  <div style={{ textAlign: 'center', padding: '12px', backgroundColor: '#f0fdf4', borderRadius: '8px', border: '1px solid #bbf7d0' }}>
                    <p style={{ margin: '0 0 2px', fontSize: '18px', fontWeight: '800', color: '#16a34a' }}>
                      {approvedDocCount}
                    </p>
                    <p style={{ margin: 0, fontSize: '10px', fontWeight: '600', color: '#15803d' }}>Approved</p>
                  </div>
                  <div style={{ textAlign: 'center', padding: '12px', backgroundColor: '#eff6ff', borderRadius: '8px', border: '1px solid #bfdbfe' }}>
                    <p style={{ margin: '0 0 2px', fontSize: '18px', fontWeight: '800', color: '#2563eb' }}>
                      {uploadedDocCount}
                    </p>
                    <p style={{ margin: 0, fontSize: '10px', fontWeight: '600', color: '#1d4ed8' }}>Uploaded</p>
                  </div>
                  <div style={{ textAlign: 'center', padding: '12px', backgroundColor: '#fffbeb', borderRadius: '8px', border: '1px solid #fde68a' }}>
                    <p style={{ margin: '0 0 2px', fontSize: '18px', fontWeight: '800', color: '#d97706' }}>
                      {pendingDocCount}
                    </p>
                    <p style={{ margin: 0, fontSize: '10px', fontWeight: '600', color: '#b45309' }}>Pending</p>
                  </div>
                  <div style={{ textAlign: 'center', padding: '12px', backgroundColor: '#fef2f2', borderRadius: '8px', border: '1px solid #fecaca' }}>
                    <p style={{ margin: '0 0 2px', fontSize: '18px', fontWeight: '800', color: '#dc2626' }}>
                      {rejectedDocCount}
                    </p>
                    <p style={{ margin: 0, fontSize: '10px', fontWeight: '600', color: '#b91c1c' }}>Rejected</p>
                  </div>
                </div>
              )}

              {/* Guidance text */}
              {requiredDocuments.length > 0 && !allRequiredApproved && (
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', padding: '12px 14px', backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', marginBottom: '4px' }}>
                  <FileText size={14} style={{ color: '#64748b', flexShrink: 0, marginTop: '1px' }} />
                  <p style={{ margin: 0, fontSize: '11px', color: '#475569', lineHeight: 1.6 }}>
                    Below are the documents required for your onboarding. Please upload each document type via the{' '}
                    <button
                      onClick={() => router.push('/dashboard/user/documents')}
                      style={{ color: '#2563eb', fontWeight: '600', background: 'none', border: 'none', padding: 0, cursor: 'pointer', textDecoration: 'underline' }}
                    >
                      Documents page
                    </button>
                    . The document type you select during upload should match the required document type listed here.
                  </p>
                </div>
              )}

              {/* Required documents list */}
              {requiredDocuments.length > 0 ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {requiredDocuments.map((doc) => {
                    const config = getDocumentStatusConfig(doc.status);
                    const StatusIcon = config.icon;
                    const isActionRequired = isPendingStatus(doc.status) || isRejectedStatus(doc.status);
                    
                    return (
                      <div
                        key={doc.id}
                        style={{
                          display: 'flex',
                          alignItems: 'flex-start',
                          justifyContent: 'space-between',
                          gap: '12px',
                          padding: '14px 16px',
                          backgroundColor: config.bgColor,
                          border: `1px solid ${config.borderColor}`,
                          borderRadius: '8px',
                          transition: 'all 0.15s',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px', flex: 1 }}>
                          <div style={{
                            width: '36px',
                            height: '36px',
                            borderRadius: '8px',
                            backgroundColor: '#fff',
                            border: `1px solid ${config.borderColor}`,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0
                          }}>
                            <StatusIcon size={16} style={{ color: config.color }} />
                          </div>
                          <div style={{ flex: 1 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                              <p style={{ margin: 0, fontSize: '13px', fontWeight: '600', color: '#0f172a' }}>
                                {doc.documentTypeName}
                              </p>
                              {doc.isMandatory && (
                                <span style={{
                                  fontSize: '9px',
                                  fontWeight: '700',
                                  padding: '2px 6px',
                                  borderRadius: '4px',
                                  backgroundColor: '#fef2f2',
                                  color: '#dc2626',
                                  textTransform: 'uppercase',
                                  letterSpacing: '0.03em'
                                }}>
                                  Required
                                </span>
                              )}
                            </div>
                            {doc.remarks && (
                              <p style={{ margin: '4px 0 0', fontSize: '11px', color: '#64748b', lineHeight: 1.4 }}>
                                {doc.remarks}
                              </p>
                            )}
                            {doc.verificationRemarks && isRejectedStatus(doc.status) && (
                              <p style={{ margin: '6px 0 0', fontSize: '11px', color: '#b91c1c', lineHeight: 1.4, fontStyle: 'italic' }}>
                                Rejection reason: {doc.verificationRemarks}
                              </p>
                            )}
                            {doc.dueDate && isPendingStatus(doc.status) && (
                              <p style={{ margin: '4px 0 0', fontSize: '10px', color: '#94a3b8', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                <Clock size={10} /> Due by {formatDate(doc.dueDate)}
                              </p>
                            )}
                          </div>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexShrink: 0 }}>
                          <span style={{
                            fontSize: '10px',
                            fontWeight: '700',
                            padding: '4px 10px',
                            borderRadius: '6px',
                            backgroundColor: '#fff',
                            color: config.color,
                            border: `1px solid ${config.borderColor}`,
                            whiteSpace: 'nowrap'
                          }}>
                            {config.label}
                          </span>
                          {isActionRequired && (
                            <button
                              onClick={() => router.push('/dashboard/user/documents')}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '4px',
                                padding: '6px 12px',
                                borderRadius: '6px',
                                border: 'none',
                                backgroundColor: '#0a0f1a',
                                color: '#fff',
                                fontSize: '10px',
                                fontWeight: '700',
                                cursor: 'pointer',
                                whiteSpace: 'nowrap'
                              }}
                            >
                              <Upload size={10} />
                              {isRejectedStatus(doc.status) ? 'Re-upload' : 'Upload'}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div style={{ textAlign: 'center', padding: '48px 0' }}>
                  <FileText size={36} style={{ color: '#cbd5e1', margin: '0 auto 10px', display: 'block' }} />
                  <p style={{ margin: 0, fontSize: '13px', color: '#94a3b8' }}>
                    No documents required for this onboarding program
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <ReviewQuestionsModal
        open={reviewModalOpen}
        review={selectedReview}
        onClose={() => {
          setReviewModalOpen(false);
          setSelectedReview(null);
        }}
        onSuccess={handleReviewSuccess}
      />
    </div>
  );
}