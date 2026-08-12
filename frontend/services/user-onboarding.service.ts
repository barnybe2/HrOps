// src/services/user-onboarding.service.ts

import { api } from '@/lib/api';

// ============================================
// INTERFACES
// ============================================

export interface OnboardingProgress {
  totalTasks: number;
  completedTasks: number;
  inProgressTasks: number;
  blockedTasks: number;
  percentage: number;
}

export interface OnboardingCoordinator {
  id: string;
  name: string;
  email: string | null;
  phone?: string | null;
  position?: string | null;
}

export interface OnboardingSummary {
  id: string;
  programName: string;
  programDescription: string | null;
  status: string;
  startDate: string | null;
  targetCompletionDate: string | null;
  actualCompletionDate: string | null;
  coordinator: OnboardingCoordinator | null;
  progress: OnboardingProgress;
  dueReviewsCount: number;
}

export interface OnboardingStatusResponse {
  isFirstLogin: boolean;
  hasActiveOnboarding: boolean;
  hasCompletedOnboarding: boolean;
  shouldShowWelcome: boolean;
  welcomeEmailSent: boolean;
  onboarding?: OnboardingSummary;
  completedOnboardingsCount: number;
}

export interface TaskPriority {
  id: string;
  name: string;
  code: string;
  color: string | null;
}

export interface TaskCategory {
  id: string;
  name: string;
  code: string;
  color: string | null;
}

export interface TaskOwner {
  nodeId: string;
  nodeName: string;
  nodeCode: string | null;
  assignedEmployee: {
    id: string;
    name: string;
    email: string | null;
    position: string | null;
  } | null;
}

export interface OnboardingTask {
  id: string;
  name: string;
  description: string | null;
  status: string;
  isBlocked: boolean;
  plannedStartDate: string | null;
  actualStartDate: string | null;
  dueDate: string | null;
  completedDate: string | null;
  completionPercentage: number;
  remarks: string | null;
  completionRemarks: string | null;
  priority: TaskPriority | null;
  category: TaskCategory | null;
  owner: TaskOwner;
  isMandatory: boolean;
  sequenceNo: number;
}

export interface OnboardingProgram {
  id: string;
  name: string;
  code: string;
  description: string | null;
  durationDays: number;
}

export interface OnboardingDetailsResponse {
  onboarding: {
    id: string;
    status: string;
    startDate: string | null;
    targetCompletionDate: string | null;
    actualCompletionDate: string | null;
    remarks: string | null;
    program: OnboardingProgram;
    coordinator: OnboardingCoordinator | null;
  };
  tasks: OnboardingTask[];
  progress: {
    totalTasks: number;
    completedTasks: number;
    inProgressTasks: number;
    notStartedTasks: number;
    blockedTasks: number;
    skippedTasks: number;
    percentage: number;
  };
  documents: {
    total: number;
    submitted: number;
    verified: number;
    pending: number;
  };
}

export interface ReviewQuestionOption {
  id: string;
  value: string;
  label: string;
  displayOrder: number;
}

export interface ReviewQuestion {
  id: string;
  question: string;
  helpText: string | null;
  answerType: string;
  isRequired: boolean;
  sequenceNo: number;
  options: ReviewQuestionOption[];
  existingAnswer?: {
    answerText: string | null;
    selectedOptionId: string | null;
  };
  linkedTaskId?: string | null;
  linkedTaskName?: string | null;
}

export interface DueReview {
  id: string;
  templateId: string;
  templateName: string;
  templateDescription: string | null;
  dueDate: string | null;
  status: string;
  isOverdue: boolean;
  daysPastDue: number;
  submittedAt: string | null;
  triggerType: string;
  triggerAfterDays: number;
  questions: ReviewQuestion[];
}

export interface ReviewAnswer {
  questionId: string;
  answerText?: string;
  selectedOptionId?: string;
  selectedOptionIds?: string[];
}

export interface SubmitReviewPayload {
  answers: ReviewAnswer[];
  overallComment?: string;
}

export interface ArchivedOnboarding {
  id: string;
  programName: string;
  programCode: string;
  status: string;
  startDate: string | null;
  completionDate: string | null;
  totalTasks: number;
  completedTasks: number;
  totalReviews: number;
  completedReviews: number;
}

// ============================================
// API FUNCTIONS
// ============================================

export async function getMyOnboardingStatus(): Promise<OnboardingStatusResponse> {
  const response = await api.get('/user/onboarding/status');
  return response.data.data;
}

export async function getMyOnboardingDetails(): Promise<OnboardingDetailsResponse> {
  const response = await api.get('/user/onboarding/details');
  return response.data.data;
}

export async function getMyDueReviews(): Promise<DueReview[]> {
  const response = await api.get('/user/onboarding/reviews');
  return response.data.data;
}

export async function submitReviewAnswers(
  reviewId: string,
  payload: SubmitReviewPayload
): Promise<{ success: boolean; message: string }> {
  const response = await api.post(`/user/onboarding/reviews/${reviewId}/submit`, payload);
  return response.data;
}

export async function getArchivedOnboardings(): Promise<ArchivedOnboarding[]> {
  const response = await api.get('/user/onboarding/archives');
  return response.data.data;
}

export async function sendWelcomeEmail(): Promise<{ success: boolean; message: string }> {
  const response = await api.post('/user/onboarding/send-welcome-email');
  return response.data;
}