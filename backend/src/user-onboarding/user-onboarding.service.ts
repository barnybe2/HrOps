// src/user-onboarding/user-onboarding.service.ts

import { Injectable, Logger, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { MailService } from '../mail/mail.service';
import { SubmitReviewDto } from './dto/submit-review.dto';

// ============================================
// INTERFACES
// ============================================

export interface OnboardingStatusResponse {
  isFirstLogin: boolean;
  hasActiveOnboarding: boolean;
  hasCompletedOnboarding: boolean;
  shouldShowWelcome: boolean;
  welcomeEmailSent: boolean;
  onboarding?: {
    id: string;
    programName: string;
    programDescription: string | null;
    status: string;
    startDate: string | null;
    targetCompletionDate: string | null;
    actualCompletionDate: string | null;
    coordinator: {
      id: string;
      name: string;
      email: string | null;
    } | null;
    progress: {
      totalTasks: number;
      completedTasks: number;
      inProgressTasks: number;
      blockedTasks: number;
      percentage: number;
    };
    dueReviewsCount: number;
  };
  completedOnboardingsCount: number;
}

export interface OnboardingTaskResponse {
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
  priority: {
    id: string;
    name: string;
    code: string;
    color: string | null;
  } | null;
  category: {
    id: string;
    name: string;
    code: string;
    color: string | null;
  } | null;
  owner: {
    nodeId: string;
    nodeName: string;
    nodeCode: string | null;
    assignedEmployee: {
      id: string;
      name: string;
      email: string | null;
      position: string | null;
    } | null;
  };
  isMandatory: boolean;
  sequenceNo: number;
}

export interface RequiredDocumentInfo {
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

export interface OnboardingDetailsResponse {
  onboarding: {
    id: string;
    status: string;
    startDate: string | null;
    targetCompletionDate: string | null;
    actualCompletionDate: string | null;
    remarks: string | null;
    program: {
      id: string;
      name: string;
      code: string;
      description: string | null;
      durationDays: number;
    };
    coordinator: {
      id: string;
      name: string;
      email: string | null;
      phone: string | null;
      position: string | null;
    } | null;
  };
  tasks: OnboardingTaskResponse[];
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
    uploaded: number;
    approved: number;
    pending: number;
    rejected: number;
    allRequiredApproved: boolean;
    requiredDocuments: RequiredDocumentInfo[];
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

export interface DueReviewResponse {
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

export interface ArchivedOnboardingResponse {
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
// VALID ONBOARDING DOCUMENT STATUS VALUES
// These are the ONLY values allowed by the DB check constraint
// PENDING      — not uploaded yet
// UPLOADED     — file uploaded, waiting for HR review
// UNDER_REVIEW — HR is reviewing
// APPROVED     — HR approved
// REJECTED     — HR rejected
// WAIVED       — requirement waived
// ============================================

// ============================================
// SERVICE
// ============================================

@Injectable()
export class UserOnboardingService {
  private readonly logger = new Logger(UserOnboardingService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly mailService: MailService,
  ) {}

  // ============================================
  // AUDIT LOG HELPER
  // ============================================
  private async createAuditLog(
    userId: string,
    username: string,
    action: string,
    entityType: string,
    entityId: string | null,
    oldValues?: any,
    newValues?: any,
  ): Promise<void> {
    try {
      await this.prisma.audit_logs.create({
        data: {
          user_id: userId,
          username,
          action,
          entity_type: entityType,
          entity_id: entityId,
          old_values: oldValues || undefined,
          new_values: newValues || undefined,
          status: 'SUCCESS',
        },
      });
    } catch (err) {
      this.logger.error(`Failed to create audit log: ${err}`);
    }
  }

  // ============================================
  // GET ONBOARDING STATUS
  // ============================================
  async getOnboardingStatus(userId: string): Promise<OnboardingStatusResponse> {
    const user = await this.prisma.users.findUnique({
      where: { id: userId },
      include: {
        employees: {
          include: {
            organization_nodes: true,
            positions: true,
          },
        },
      },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Check login history count
    const loginCount = await this.prisma.login_history.count({
      where: {
        user_id: userId,
        login_status: 'SUCCESS',
      },
    });

    const isFirstLogin = loginCount <= 1;

    // Check if welcome email/notification was already sent
    const existingWelcomeNotification = await this.prisma.notifications.findFirst({
      where: {
        recipient_id: userId,
        entity_type: 'USER',
        entity_id: userId,
        title: {
          in: ['Welcome to the Team!', 'Welcome to Our HR Platform!'],
        },
      },
    });

    const welcomeEmailSent = !!existingWelcomeNotification;

    // Show welcome if: no welcome notification has been sent yet
    const shouldShowWelcome = !welcomeEmailSent;

    // Check for active onboarding
    const activeOnboarding = await this.prisma.employee_onboarding.findFirst({
      where: {
        employee_id: user.employee_id,
        status: { in: ['DRAFT', 'IN_PROGRESS'] },
      },
      include: {
        onboarding_programs: true,
        employees_employee_onboarding_coordinator_employee_idToemployees: {
          select: {
            id: true,
            full_name: true,
            email: true,
          },
        },
        employee_onboarding_tasks: {
          select: {
            status: true,
            is_blocked: true,
          },
        },
        employee_onboarding_reviews: {
          include: {
            review_templates: true,
          },
        },
      },
      orderBy: {
        created_at: 'desc',
      },
    });

    // Check for completed onboardings
    const completedOnboardingsCount = await this.prisma.employee_onboarding.count({
      where: {
        employee_id: user.employee_id,
        status: 'COMPLETED',
      },
    });

    const hasActiveOnboarding = !!activeOnboarding;
    const hasCompletedOnboarding = completedOnboardingsCount > 0;

    let onboardingData: OnboardingStatusResponse['onboarding'] = undefined;

    if (activeOnboarding) {
      const tasks = activeOnboarding.employee_onboarding_tasks;
      const totalTasks = tasks.length;
      const completedTasks = tasks.filter(t => t.status === 'COMPLETED').length;
      const inProgressTasks = tasks.filter(t => t.status === 'IN_PROGRESS').length;
      const blockedTasks = tasks.filter(t => t.is_blocked).length;
      const percentage = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

      // Count ALL unsubmitted reviews (not just due ones)
      let dueReviewsCount = 0;
      const startDate = activeOnboarding.start_date;

      if (startDate) {
        const now = new Date();
        const daysSinceStart = Math.floor(
          (now.getTime() - new Date(startDate).getTime()) / (1000 * 60 * 60 * 24),
        );

        dueReviewsCount = activeOnboarding.employee_onboarding_reviews.filter(review => {
          if (review.status === 'SUBMITTED' || review.status === 'REVIEWED') return false;
          const triggerDays = review.review_templates?.trigger_after_days || 0;
          return daysSinceStart >= triggerDays;
        }).length;
      }

      const coordinator =
        activeOnboarding.employees_employee_onboarding_coordinator_employee_idToemployees;

      onboardingData = {
        id: activeOnboarding.id,
        programName: activeOnboarding.onboarding_programs.name,
        programDescription: activeOnboarding.onboarding_programs.description,
        status: activeOnboarding.status,
        startDate: activeOnboarding.start_date?.toISOString() || null,
        targetCompletionDate: activeOnboarding.target_completion_date?.toISOString() || null,
        actualCompletionDate: activeOnboarding.actual_completion_date?.toISOString() || null,
        coordinator: coordinator
          ? {
              id: coordinator.id,
              name: coordinator.full_name || 'Unknown',
              email: coordinator.email,
            }
          : null,
        progress: {
          totalTasks,
          completedTasks,
          inProgressTasks,
          blockedTasks,
          percentage,
        },
        dueReviewsCount,
      };
    }

    return {
      isFirstLogin,
      hasActiveOnboarding,
      hasCompletedOnboarding,
      shouldShowWelcome,
      welcomeEmailSent,
      onboarding: onboardingData,
      completedOnboardingsCount,
    };
  }

  // ============================================
  // GET ONBOARDING DETAILS WITH TASKS
  // ============================================
  async getOnboardingDetails(userId: string): Promise<OnboardingDetailsResponse> {
    const user = await this.prisma.users.findUnique({
      where: { id: userId },
      select: { employee_id: true, username: true },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const onboarding = await this.prisma.employee_onboarding.findFirst({
      where: {
        employee_id: user.employee_id,
        status: { in: ['DRAFT', 'IN_PROGRESS'] },
      },
      include: {
        onboarding_programs: true,
        employees_employee_onboarding_coordinator_employee_idToemployees: {
          include: {
            positions: true,
          },
        },
        employee_onboarding_tasks: {
          include: {
            onboarding_program_tasks: {
              include: {
                onboarding_task_types: {
                  include: {
                    task_priorities: true,
                    task_type_categories: true,
                  },
                },
                task_priorities: true,
              },
            },
            organization_nodes: true,
            employees_employee_onboarding_tasks_assigned_employee_idToemployees: {
              include: {
                positions: true,
              },
            },
          },
          orderBy: [
            { onboarding_program_tasks: { sequence_no: 'asc' } },
            { created_at: 'asc' },
          ],
        },
        employee_onboarding_documents: {
          include: {
            onboarding_program_document_requirements: {
              include: {
                document_types: true,
              },
            },
            employee_documents: {
              select: {
                id: true,
                status: true,
                file_name: true,
              },
            },
          },
        },
      },
      orderBy: {
        created_at: 'desc',
      },
    });

    if (!onboarding) {
      throw new NotFoundException('No active onboarding found');
    }

    // Audit log
    await this.createAuditLog(
      userId, user.username, 'VIEW_ONBOARDING_DETAILS',
      'EMPLOYEE_ONBOARDING', onboarding.id,
      null, { programName: onboarding.onboarding_programs.name },
    );

    const tasks: OnboardingTaskResponse[] = onboarding.employee_onboarding_tasks.map(task => {
      const programTask = task.onboarding_program_tasks;
      const taskType = programTask?.onboarding_task_types;
      const priority = programTask?.task_priorities || taskType?.task_priorities;
      const category = taskType?.task_type_categories;
      const assignedEmployee =
        task.employees_employee_onboarding_tasks_assigned_employee_idToemployees;

      return {
        id: task.id,
        name: taskType?.name || 'Unknown Task',
        description: taskType?.description || null,
        status: task.status,
        isBlocked: task.is_blocked,
        plannedStartDate: task.planned_start_date?.toISOString() || null,
        actualStartDate: task.actual_start_date?.toISOString() || null,
        dueDate: task.due_date?.toISOString() || null,
        completedDate: task.completed_date?.toISOString() || null,
        completionPercentage: Number(task.completion_percentage) || 0,
        remarks: task.remarks,
        completionRemarks: task.completion_remarks,
        priority: priority
          ? { id: priority.id, name: priority.name, code: priority.code, color: priority.color }
          : null,
        category: category
          ? { id: category.id, name: category.name, code: category.code, color: category.color || null }
          : null,
        owner: {
          nodeId: task.owner_node_id,
          nodeName: task.organization_nodes?.name || 'Unknown',
          nodeCode: task.organization_nodes?.code || null,
          assignedEmployee: assignedEmployee
            ? { id: assignedEmployee.id, name: assignedEmployee.full_name || 'Unknown', email: assignedEmployee.email, position: assignedEmployee.positions?.title || null }
            : null,
        },
        isMandatory: programTask?.is_mandatory ?? true,
        sequenceNo: programTask?.sequence_no || 0,
      };
    });

    const taskStats = tasks.reduce(
      (acc, task) => {
        acc.total++;
        if (task.status === 'COMPLETED') acc.completed++;
        else if (task.status === 'IN_PROGRESS') acc.inProgress++;
        else if (task.status === 'NOT_STARTED') acc.notStarted++;
        else if (task.status === 'SKIPPED') acc.skipped++;
        if (task.isBlocked) acc.blocked++;
        return acc;
      },
      { total: 0, completed: 0, inProgress: 0, notStarted: 0, blocked: 0, skipped: 0 },
    );

    // Build detailed document requirements list
    const startDate = onboarding.start_date;
    const requiredDocuments: RequiredDocumentInfo[] = onboarding.employee_onboarding_documents.map(doc => {
      const requirement = doc.onboarding_program_document_requirements;
      const documentType = requirement?.document_types;

      // Calculate due date based on start_date + due_after_days
      let dueDate: string | null = null;
      if (startDate && requirement?.due_after_days !== undefined) {
        const dueDateObj = new Date(startDate);
        dueDateObj.setDate(dueDateObj.getDate() + requirement.due_after_days);
        dueDate = dueDateObj.toISOString();
      }

      return {
        id: doc.id,
        documentTypeId: requirement?.document_type_id || '',
        documentTypeName: documentType?.name || 'Unknown Document',
        documentTypeCode: documentType?.code || '',
        isMandatory: requirement?.is_mandatory ?? true,
        dueAfterDays: requirement?.due_after_days ?? 0,
        dueDate,
        remarks: requirement?.remarks || null,
        status: doc.status,
        employeeDocumentId: doc.employee_document_id,
        verifiedAt: doc.verified_at?.toISOString() || null,
        verificationRemarks: doc.verification_remarks,
      };
    });

    // Calculate document statistics
    // Uses EXACT status values from the DB check constraint
    const docStats = requiredDocuments.reduce(
      (acc, doc) => {
        acc.total++;
        switch (doc.status) {
          case 'APPROVED':
            acc.approved++;
            break;
          case 'UPLOADED':
          case 'UNDER_REVIEW':
            acc.uploaded++;
            break;
          case 'REJECTED':
            acc.rejected++;
            break;
          case 'PENDING':
          default:
            // PENDING = not yet uploaded, WAIVED or unknown also falls here
            acc.pending++;
            break;
        }
        return acc;
      },
      { total: 0, uploaded: 0, approved: 0, pending: 0, rejected: 0 },
    );

    // Check if all mandatory documents are approved
    const mandatoryDocs = requiredDocuments.filter(doc => doc.isMandatory);
    const allRequiredApproved = mandatoryDocs.length > 0 && mandatoryDocs.every(doc => doc.status === 'APPROVED');

    const coordinator =
      onboarding.employees_employee_onboarding_coordinator_employee_idToemployees;

    return {
      onboarding: {
        id: onboarding.id,
        status: onboarding.status,
        startDate: onboarding.start_date?.toISOString() || null,
        targetCompletionDate: onboarding.target_completion_date?.toISOString() || null,
        actualCompletionDate: onboarding.actual_completion_date?.toISOString() || null,
        remarks: onboarding.remarks,
        program: {
          id: onboarding.onboarding_programs.id,
          name: onboarding.onboarding_programs.name,
          code: onboarding.onboarding_programs.code,
          description: onboarding.onboarding_programs.description,
          durationDays: onboarding.onboarding_programs.duration_days,
        },
        coordinator: coordinator
          ? { id: coordinator.id, name: coordinator.full_name || 'Unknown', email: coordinator.email, phone: coordinator.phone_number, position: coordinator.positions?.title || null }
          : null,
      },
      tasks,
      progress: {
        totalTasks: taskStats.total,
        completedTasks: taskStats.completed,
        inProgressTasks: taskStats.inProgress,
        notStartedTasks: taskStats.notStarted,
        blockedTasks: taskStats.blocked,
        skippedTasks: taskStats.skipped,
        percentage: taskStats.total > 0 ? Math.round((taskStats.completed / taskStats.total) * 100) : 0,
      },
      documents: {
        total: docStats.total,
        uploaded: docStats.uploaded,
        approved: docStats.approved,
        pending: docStats.pending,
        rejected: docStats.rejected,
        allRequiredApproved,
        requiredDocuments,
      },
    };
  }

  // ============================================
  // GET DUE REVIEWS — shows ALL pending reviews
  // including overdue ones with status colors
  // ============================================
  async getDueReviews(userId: string): Promise<DueReviewResponse[]> {
    const user = await this.prisma.users.findUnique({
      where: { id: userId },
      select: { employee_id: true, username: true },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const onboarding = await this.prisma.employee_onboarding.findFirst({
      where: {
        employee_id: user.employee_id,
        status: { in: ['DRAFT', 'IN_PROGRESS'] },
      },
      include: {
        employee_onboarding_reviews: {
          include: {
            review_templates: {
              include: {
                review_template_questions: {
                  include: {
                    review_template_question_options: {
                      orderBy: { display_order: 'asc' },
                    },
                    onboarding_program_tasks: {
                      include: {
                        onboarding_task_types: true,
                      },
                    },
                  },
                  orderBy: { sequence_no: 'asc' },
                },
              },
            },
            employee_onboarding_review_answers: true,
          },
        },
      },
      orderBy: {
        created_at: 'desc',
      },
    });

    if (!onboarding) {
      return [];
    }

    const now = new Date();
    const startDate = onboarding.start_date;

    if (!startDate) {
      return [];
    }

    const daysSinceStart = Math.floor(
      (now.getTime() - new Date(startDate).getTime()) / (1000 * 60 * 60 * 24),
    );

    const reviews: DueReviewResponse[] = [];

    for (const review of onboarding.employee_onboarding_reviews) {
      const template = review.review_templates;
      if (!template) continue;

      // Skip already submitted/reviewed
      if (review.status === 'SUBMITTED' || review.status === 'REVIEWED') {
        continue;
      }

      const triggerDays = template.trigger_after_days || 0;
      const isDue = daysSinceStart >= triggerDays;

      // Show ALL reviews that are due — including overdue ones
      if (!isDue) continue;

      // Calculate due date and overdue status
      const dueDate = new Date(startDate);
      dueDate.setDate(dueDate.getDate() + triggerDays);
      const isOverdue = now.getTime() > dueDate.getTime();
      const daysPastDue = isOverdue
        ? Math.floor((now.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24))
        : 0;

      // Map questions
      const questions: ReviewQuestion[] = template.review_template_questions.map(q => {
        const existingAnswer = review.employee_onboarding_review_answers.find(
          a => a.review_template_question_id === q.id,
        );

        const linkedTask = q.onboarding_program_tasks;

        return {
          id: q.id,
          question: q.question,
          helpText: q.help_text,
          answerType: q.answer_type,
          isRequired: q.is_required,
          sequenceNo: q.sequence_no,
          options: q.review_template_question_options.map(o => ({
            id: o.id,
            value: o.option_value,
            label: o.option_label,
            displayOrder: o.display_order,
          })),
          existingAnswer: existingAnswer
            ? { answerText: existingAnswer.answer_text, selectedOptionId: existingAnswer.selected_option_id }
            : undefined,
          linkedTaskId: linkedTask?.id || null,
          linkedTaskName: linkedTask?.onboarding_task_types?.name || null,
        };
      });

      reviews.push({
        id: review.id,
        templateId: template.id,
        templateName: template.name,
        templateDescription: template.description,
        dueDate: dueDate.toISOString(),
        status: review.status,
        isOverdue,
        daysPastDue,
        submittedAt: review.submitted_at?.toISOString() || null,
        triggerType: template.trigger_type,
        triggerAfterDays: template.trigger_after_days,
        questions,
      });
    }

    // Sort: overdue first, then by due date
    reviews.sort((a, b) => {
      if (a.isOverdue && !b.isOverdue) return -1;
      if (!a.isOverdue && b.isOverdue) return 1;
      if (!a.dueDate) return 1;
      if (!b.dueDate) return -1;
      return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
    });

    // Audit log
    await this.createAuditLog(
      userId, user.username, 'VIEW_DUE_REVIEWS',
      'EMPLOYEE_ONBOARDING', onboarding.id,
      null, { reviewCount: reviews.length, overdueCount: reviews.filter(r => r.isOverdue).length },
    );

    return reviews;
  }

  // ============================================
  // SUBMIT REVIEW ANSWERS
  // ============================================
  async submitReviewAnswers(
    userId: string,
    reviewId: string,
    dto: SubmitReviewDto,
  ): Promise<{ success: boolean; message: string }> {
    const user = await this.prisma.users.findUnique({
      where: { id: userId },
      select: { employee_id: true, username: true },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Verify review belongs to user's onboarding
    const review = await this.prisma.employee_onboarding_reviews.findFirst({
      where: {
        id: reviewId,
        employee_onboarding: {
          employee_id: user.employee_id,
        },
      },
      include: {
        review_templates: {
          include: {
            review_template_questions: true,
          },
        },
        employee_onboarding: {
          select: { id: true },
        },
      },
    });

    if (!review) {
      throw new NotFoundException('Review not found or does not belong to your onboarding');
    }

    if (review.status === 'SUBMITTED' || review.status === 'REVIEWED') {
      throw new BadRequestException('This review has already been submitted');
    }

    // Validate required questions
    const requiredQuestions =
      review.review_templates?.review_template_questions
        .filter(q => q.is_required)
        .map(q => q.id) || [];

    const answeredQuestionIds = dto.answers.map(a => a.questionId);

    for (const requiredId of requiredQuestions) {
      if (!answeredQuestionIds.includes(requiredId)) {
        const question = review.review_templates?.review_template_questions.find(
          q => q.id === requiredId,
        );
        throw new BadRequestException(
          `Required question not answered: ${question?.question || requiredId}`,
        );
      }
    }

    const now = new Date();
    const oldStatus = review.status;

    await this.prisma.$transaction(async tx => {
      // Delete existing answers
      await tx.employee_onboarding_review_answers.deleteMany({
        where: { employee_onboarding_review_id: reviewId },
      });

      // Insert new answers
      for (const answer of dto.answers) {
        const question = review.review_templates?.review_template_questions.find(
          q => q.id === answer.questionId,
        );
        if (!question) continue;

        await tx.employee_onboarding_review_answers.create({
          data: {
            employee_onboarding_review_id: reviewId,
            review_template_question_id: answer.questionId,
            question_snapshot: question.question,
            answer_text: answer.answerText || null,
            selected_option_id: answer.selectedOptionId || null,
            answered_at: now,
          },
        });
      }

      // Update review status
      await tx.employee_onboarding_reviews.update({
        where: { id: reviewId },
        data: {
          status: 'SUBMITTED',
          submitted_at: now,
          overall_comment: dto.overallComment || null,
          updated_at: now,
        },
      });
    });

    // Audit log
    await this.createAuditLog(
      userId, user.username, 'SUBMIT_ONBOARDING_REVIEW',
      'EMPLOYEE_ONBOARDING_REVIEW', reviewId,
      { status: oldStatus },
      {
        status: 'SUBMITTED',
        templateName: review.review_templates?.name,
        answersCount: dto.answers.length,
        overallComment: dto.overallComment || null,
      },
    );

    // Create notification for HR/coordinator
    try {
      const onboarding = await this.prisma.employee_onboarding.findUnique({
        where: { id: review.employee_onboarding.id },
        include: {
          employees_employee_onboarding_employee_idToemployees: {
            select: { full_name: true },
          },
          employees_employee_onboarding_coordinator_employee_idToemployees: {
            select: { id: true },
            include: { users: { select: { id: true } } },
          },
        },
      });

      const coordinatorUser = onboarding?.employees_employee_onboarding_coordinator_employee_idToemployees?.users;
      const employeeName = onboarding?.employees_employee_onboarding_employee_idToemployees?.full_name || 'An employee';

      if (coordinatorUser) {
        await this.prisma.notifications.create({
          data: {
            recipient_id: coordinatorUser.id,
            recipient_type: 'USER',
            title: 'Onboarding Review Submitted',
            message: `${employeeName} has submitted their "${review.review_templates?.name}" review.`,
            type: 'ACTION_REQUIRED',
            link: `/dashboard/hr/onboarding`,
            entity_type: 'EMPLOYEE_ONBOARDING_REVIEW',
            entity_id: reviewId,
          },
        });
      }
    } catch (notifErr) {
      this.logger.error(`Failed to send review notification: ${notifErr}`);
    }

    this.logger.log(`Review ${reviewId} submitted by user ${userId}`);

    return {
      success: true,
      message: 'Review submitted successfully',
    };
  }

  // ============================================
  // GET ARCHIVED ONBOARDINGS
  // ============================================
  async getArchivedOnboardings(userId: string): Promise<ArchivedOnboardingResponse[]> {
    const user = await this.prisma.users.findUnique({
      where: { id: userId },
      select: { employee_id: true, username: true },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const completedOnboardings = await this.prisma.employee_onboarding.findMany({
      where: {
        employee_id: user.employee_id,
        status: 'COMPLETED',
      },
      include: {
        onboarding_programs: true,
        employee_onboarding_tasks: {
          select: { status: true },
        },
        employee_onboarding_reviews: {
          select: { status: true },
        },
      },
      orderBy: {
        actual_completion_date: 'desc',
      },
    });

    // Audit log
    await this.createAuditLog(
      userId, user.username, 'VIEW_ONBOARDING_ARCHIVES',
      'EMPLOYEE_ONBOARDING', null,
      null, { count: completedOnboardings.length },
    );

    return completedOnboardings.map(ob => {
      const totalTasks = ob.employee_onboarding_tasks.length;
      const completedTasks = ob.employee_onboarding_tasks.filter(t => t.status === 'COMPLETED').length;
      const totalReviews = ob.employee_onboarding_reviews.length;
      const completedReviews = ob.employee_onboarding_reviews.filter(
        r => r.status === 'SUBMITTED' || r.status === 'REVIEWED',
      ).length;

      return {
        id: ob.id,
        programName: ob.onboarding_programs.name,
        programCode: ob.onboarding_programs.code,
        status: ob.status,
        startDate: ob.start_date?.toISOString() || null,
        completionDate: ob.actual_completion_date?.toISOString() || null,
        totalTasks,
        completedTasks,
        totalReviews,
        completedReviews,
      };
    });
  }

  // ============================================
  // SEND WELCOME EMAIL
  // No longer depends on isFirstLogin
  // Only checks if welcome was already sent
  // ============================================
  async sendWelcomeEmail(userId: string): Promise<{ success: boolean; message: string }> {
    const user = await this.prisma.users.findUnique({
      where: { id: userId },
      include: {
        employees: {
          include: {
            organization_nodes: true,
            positions: true,
          },
        },
      },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const employee = user.employees;
    if (!employee || !employee.email) {
      this.logger.warn(`Cannot send welcome email: No employee email for user ${userId}`);
      return { success: false, message: 'No email address found for employee' };
    }

    // Check if welcome was already sent — by notification
    const existingWelcome = await this.prisma.notifications.findFirst({
      where: {
        recipient_id: userId,
        entity_type: 'USER',
        entity_id: userId,
        title: { in: ['Welcome to the Team!', 'Welcome to Our HR Platform!'] },
      },
    });

    if (existingWelcome) {
      this.logger.log(`Welcome already sent for user ${userId}, skipping`);
      return { success: true, message: 'Welcome email already sent' };
    }

    // Check for active onboarding
    const activeOnboarding = await this.prisma.employee_onboarding.findFirst({
      where: {
        employee_id: employee.id,
        status: { in: ['DRAFT', 'IN_PROGRESS'] },
      },
      include: { onboarding_programs: true },
    });

    const hasOnboarding = !!activeOnboarding;

    // Send email
    const result = await this.mailService.sendWelcomeEmail({
      recipientEmail: employee.email,
      recipientName: employee.full_name || `${employee.first_name} ${employee.last_name}`,
      username: user.username,
      positionTitle: employee.positions?.title,
      departmentName: employee.organization_nodes?.name,
      hasOnboarding,
      onboardingProgramName: activeOnboarding?.onboarding_programs?.name,
    });

    if (result.success) {
      this.logger.log(`Welcome email sent to ${employee.email} for user ${userId}`);
    } else {
      this.logger.error(`Failed to send welcome email to ${employee.email}: ${result.error}`);
    }

    // Always create notification so we don't retry
    try {
      await this.prisma.notifications.create({
        data: {
          recipient_id: userId,
          recipient_type: 'USER',
          title: hasOnboarding ? 'Welcome to the Team!' : 'Welcome to Our HR Platform!',
          message: hasOnboarding
            ? `You have been enrolled in ${activeOnboarding?.onboarding_programs?.name}. Check your email for details.`
            : 'Your account has been activated. Explore the HR platform to manage your documents and requests.',
          type: 'INFO',
          link: '/dashboard/user',
          entity_type: 'USER',
          entity_id: userId,
        },
      });
    } catch (notifError) {
      this.logger.error(`Failed to create welcome notification: ${notifError}`);
    }

    // Audit log
    await this.createAuditLog(
      userId, user.username, 'WELCOME_EMAIL_SENT',
      'USER', userId,
      null,
      { emailSent: result.success, hasOnboarding, recipientEmail: employee.email },
    );

    return {
      success: result.success,
      message: result.success
        ? 'Welcome email sent successfully'
        : `Email delivery failed: ${result.error || 'Unknown error'}. Notification created.`,
    };
  }
}