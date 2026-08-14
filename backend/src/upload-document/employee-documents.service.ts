import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { promises as fs } from 'fs';
import { join } from 'path';

import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { FileSecurityService } from './file-security.service';
import { NotificationsService } from '../hr-notifications/notifications.service';
import { FILE_UPLOAD_CONFIG } from './file-upload.config';
import { UploadDocumentDto } from './dto/upload-document.dto';
import { ReviewDocumentDto } from './dto/review-document.dto';

type OnboardingDocumentStatus =
  | 'PENDING'
  | 'UPLOADED'
  | 'UNDER_REVIEW'
  | 'APPROVED'
  | 'REJECTED'
  | 'WAIVED';

@Injectable()
export class EmployeeDocumentsService {
  private readonly logger = new Logger(EmployeeDocumentsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
    private readonly fileSecurityService: FileSecurityService,
    private readonly notificationsService: NotificationsService,
  ) {}

  // =========================
  // PUBLIC: Resolve Employee ID from User ID
  // =========================
  async resolveEmployeeId(userId: string): Promise<string | undefined> {
    if (!userId) return undefined;

    const user = await this.prisma.users.findUnique({
      where: { id: userId },
      select: { employee_id: true },
    });

    return user?.employee_id || undefined;
  }

  // =========================
  // MAP EMPLOYEE DOCUMENT STATUS TO ONBOARDING STATUS
  // Constraint-safe: only returns PENDING | UPLOADED | APPROVED | REJECTED
  // =========================
  private mapToOnboardingDocumentStatus(
    documentStatus: string,
  ): OnboardingDocumentStatus {
    switch (documentStatus) {
      case 'APPROVED':
        return 'APPROVED';
      case 'REJECTED':
        return 'REJECTED';
      case 'PENDING':
      default:
        return 'UPLOADED';
    }
  }

  // =========================
  // SYNC DOCUMENT WITH ONBOARDING
  // =========================
  private async syncWithOnboarding(
    employeeId: string,
    documentTypeId: string,
    employeeDocumentId: string,
    documentStatus: string,
    options?: {
      reviewerEmployeeId?: string;
      remarks?: string | null;
    },
  ): Promise<void> {
    try {
      // Find ALL active onboardings for this employee (DRAFT or IN_PROGRESS)
      const activeOnboardings = await this.prisma.employee_onboarding.findMany({
        where: {
          employee_id: employeeId,
          status: { in: ['DRAFT', 'IN_PROGRESS'] },
        },
        select: { id: true },
      });

      if (!activeOnboardings.length) {
        this.logger.debug(
          `syncWithOnboarding: No active onboarding for employee ${employeeId}`,
        );
        return;
      }

      const onboardingIds = activeOnboardings.map(o => o.id);

      // Strategy 1: Match by document_type_id through the requirement relation
      let onboardingDocuments =
        await this.prisma.employee_onboarding_documents.findMany({
          where: {
            employee_onboarding_id: { in: onboardingIds },
            onboarding_program_document_requirements: {
              document_type_id: documentTypeId,
            },
          },
          include: {
            onboarding_program_document_requirements: {
              include: {
                document_types: { select: { id: true, name: true } },
              },
            },
          },
        });

      // Strategy 2: If no match by type, try matching by existing employee_document_id
      // This handles re-uploads where the document_type might have been linked before
      if (!onboardingDocuments.length) {
        this.logger.debug(
          `syncWithOnboarding: No match by document_type_id ${documentTypeId}, trying by employee_document_id ${employeeDocumentId}`,
        );

        onboardingDocuments =
          await this.prisma.employee_onboarding_documents.findMany({
            where: {
              employee_onboarding_id: { in: onboardingIds },
              employee_document_id: employeeDocumentId,
            },
            include: {
              onboarding_program_document_requirements: {
                include: {
                  document_types: { select: { id: true, name: true } },
                },
              },
            },
          });
      }

      // Strategy 3: Direct join query as final fallback
      if (!onboardingDocuments.length) {
        this.logger.debug(
          `syncWithOnboarding: No match by employee_document_id either, trying raw requirement lookup`,
        );

        // Find all requirements for these onboardings that match the document type
        const matchingRequirements =
          await this.prisma.onboarding_program_document_requirements.findMany({
            where: {
              document_type_id: documentTypeId,
              onboarding_programs: {
                employee_onboarding: {
                  some: {
                    id: { in: onboardingIds },
                  },
                },
              },
            },
            select: { id: true },
          });

        if (matchingRequirements.length) {
          const requirementIds = matchingRequirements.map(r => r.id);

          onboardingDocuments =
            await this.prisma.employee_onboarding_documents.findMany({
              where: {
                employee_onboarding_id: { in: onboardingIds },
                onboarding_program_document_requirement_id: {
                  in: requirementIds,
                },
              },
              include: {
                onboarding_program_document_requirements: {
                  include: {
                    document_types: { select: { id: true, name: true } },
                  },
                },
              },
            });
        }
      }

      if (!onboardingDocuments.length) {
        this.logger.warn(
          `syncWithOnboarding: Could not find any matching onboarding document record. ` +
          `employeeId=${employeeId}, documentTypeId=${documentTypeId}, ` +
          `employeeDocumentId=${employeeDocumentId}, onboardingIds=${onboardingIds.join(',')}`,
        );
        return;
      }

      const mappedStatus = this.mapToOnboardingDocumentStatus(documentStatus);

      this.logger.log(
        `syncWithOnboarding: Updating ${onboardingDocuments.length} onboarding document(s) ` +
        `to status=${mappedStatus} (from documentStatus=${documentStatus})`,
      );

      // Update ALL matching onboarding documents
      for (const onboardingDocument of onboardingDocuments) {
        const updateData: any = {
          employee_document_id: employeeDocumentId,
          status: mappedStatus,
          updated_at: new Date(),
        };

        if (mappedStatus === 'APPROVED') {
          updateData.verified_at = new Date();
          updateData.verified_by = options?.reviewerEmployeeId || null;
          updateData.verification_remarks = options?.remarks || null;
        } else if (mappedStatus === 'REJECTED') {
          updateData.verified_at = null;
          updateData.verified_by = options?.reviewerEmployeeId || null;
          updateData.verification_remarks =
            options?.remarks || 'Document rejected';
        } else {
          // UPLOADED status — clear verification fields
          updateData.verified_at = null;
          updateData.verified_by = null;
          updateData.verification_remarks = null;
        }

        await this.prisma.employee_onboarding_documents.update({
          where: { id: onboardingDocument.id },
          data: updateData,
        });

        this.logger.log(
          `syncWithOnboarding: Updated onboarding document ${onboardingDocument.id} ` +
          `to status=${mappedStatus}, linked employee_document_id=${employeeDocumentId}`,
        );

        // Notify coordinator when document is uploaded
        if (mappedStatus === 'UPLOADED') {
          const onboarding = await this.prisma.employee_onboarding.findUnique({
            where: { id: onboardingDocument.employee_onboarding_id },
            select: {
              coordinator_employee_id: true,
              employees_employee_onboarding_employee_idToemployees: {
                select: { full_name: true },
              },
            },
          });

          if (onboarding?.coordinator_employee_id) {
            const coordUser = await this.prisma.users.findFirst({
              where: {
                employee_id: onboarding.coordinator_employee_id,
                is_active: true,
              },
              select: { id: true },
            });

            if (coordUser) {
              const empName =
                onboarding
                  .employees_employee_onboarding_employee_idToemployees
                  ?.full_name || 'Employee';
              const docName =
                onboardingDocument
                  .onboarding_program_document_requirements?.document_types
                  ?.name || 'Document';

              await this.prisma.notifications.create({
                data: {
                  recipient_id: coordUser.id,
                  recipient_type: 'USER',
                  title: 'Onboarding Document Uploaded',
                  message: `${empName} has uploaded "${docName}" for onboarding review.`,
                  type: 'INFO',
                  link: '/dashboard/hr/onboarding',
                  entity_type: 'EMPLOYEE_ONBOARDING',
                  entity_id: onboardingDocument.employee_onboarding_id,
                },
              });
            }
          }
        }
      }
    } catch (error) {
      this.logger.error(
        `syncWithOnboarding FAILED: employeeId=${employeeId}, ` +
        `documentTypeId=${documentTypeId}, employeeDocumentId=${employeeDocumentId}`,
        error instanceof Error ? error.stack : error,
      );
    }
  }

  // =========================
  // FIND ALL DOCUMENTS (HR Admin only)
  // =========================
  async findAll(filters?: {
    status?: string;
    employeeId?: string;
    documentTypeId?: string;
  }) {
    return this.prisma.employee_documents.findMany({
      where: {
        is_active: true,
        ...(filters?.status && { status: filters.status }),
        ...(filters?.employeeId && { employee_id: filters.employeeId }),
        ...(filters?.documentTypeId && {
          document_type_id: filters.documentTypeId,
        }),
        employees_employee_documents_employee_idToemployees: {
          NOT: {
            users: {
              is: {
                roles: {
                  code: {
                    in: ['SUPER_ADMIN', 'SYSTEM_ADMIN', 'SYS_ADMIN'],
                  },
                },
              },
            },
          },
        },
      },
      include: {
        document_types: true,
        employees_employee_documents_employee_idToemployees: {
          select: {
            id: true,
            employee_code: true,
            first_name: true,
            last_name: true,
            full_name: true,
          },
        },
        employees_employee_documents_uploaded_by_employee_idToemployees: {
          select: {
            id: true,
            employee_code: true,
            first_name: true,
            last_name: true,
            full_name: true,
          },
        },
        employee_document_versions: {
          orderBy: { version_number: 'desc' },
          take: 5,
        },
      },
      orderBy: { created_at: 'desc' },
    });
  }

  // =========================
  // FIND DOCUMENTS BY EMPLOYEE — with ownership check
  // =========================
  async findByEmployee(
    employeeId: string,
    requestingEmployeeId?: string,
    isHrAdmin?: boolean,
  ) {
    if (
      !isHrAdmin &&
      requestingEmployeeId &&
      requestingEmployeeId !== employeeId
    ) {
      throw new ForbiddenException('You can only view your own documents');
    }

    return this.prisma.employee_documents.findMany({
      where: {
        employee_id: employeeId,
        is_active: true,
      },
      include: {
        document_types: true,
        employees_employee_documents_uploaded_by_employee_idToemployees: {
          select: { id: true, full_name: true },
        },
        employee_document_versions: {
          orderBy: { version_number: 'desc' },
          take: 3,
        },
      },
      orderBy: { created_at: 'desc' },
    });
  }

  // =========================
  // FIND ONE — with ownership check
  // =========================
  async findOne(
    id: string,
    requestingEmployeeId?: string,
    isHrAdmin?: boolean,
  ) {
    const document = await this.prisma.employee_documents.findUnique({
      where: { id },
      include: {
        document_types: true,
        employees_employee_documents_employee_idToemployees: {
          select: {
            id: true,
            employee_code: true,
            first_name: true,
            last_name: true,
            full_name: true,
          },
        },
        employees_employee_documents_uploaded_by_employee_idToemployees: {
          select: {
            id: true,
            employee_code: true,
            first_name: true,
            last_name: true,
            full_name: true,
          },
        },
        employee_document_versions: {
          orderBy: { version_number: 'desc' },
          include: {
            employees: { select: { id: true, full_name: true } },
          },
        },
      },
    });

    if (!document) {
      throw new NotFoundException('Document not found');
    }

    if (
      !isHrAdmin &&
      requestingEmployeeId &&
      document.employee_id !== requestingEmployeeId
    ) {
      throw new ForbiddenException('You do not have access to this document');
    }

    return document;
  }

  // =========================
  // UPLOAD DOCUMENT (SECURED)
  // =========================
  async upload(
    dto: UploadDocumentDto,
    file: Express.Multer.File,
    uploadSource: 'EMPLOYEE' | 'HR_ADMIN',
    actor: {
      userId?: string;
      username?: string;
      employeeId?: string;
      ipAddress?: string;
    },
  ) {
    let uploaderEmployeeId = actor.employeeId;

    if (!uploaderEmployeeId && actor.userId) {
      uploaderEmployeeId = await this.resolveEmployeeId(actor.userId);
    }

    if (!uploaderEmployeeId && uploadSource === 'HR_ADMIN') {
      uploaderEmployeeId = dto.employee_id;
    }

    if (!uploaderEmployeeId) {
      throw new BadRequestException(
        'Unable to determine uploader employee ID. Please ensure you have an employee profile linked.',
      );
    }

    if (uploadSource === 'EMPLOYEE' && uploaderEmployeeId !== dto.employee_id) {
      throw new ForbiddenException(
        'You can only upload documents for yourself',
      );
    }

    const rateLimitResult = await this.fileSecurityService.checkRateLimit(
      uploaderEmployeeId,
      actor,
    );
    if (!rateLimitResult.allowed) {
      throw new ForbiddenException(
        `Upload rate limit exceeded. Please wait until ${rateLimitResult.resetTime.toISOString()}`,
      );
    }

    const validationResult = await this.fileSecurityService.validateFile(
      file,
      dto.employee_id,
      actor,
    );
    if (!validationResult.isValid) {
      await this.fileSecurityService.quarantineFile(
        file.buffer,
        file.originalname,
        validationResult.errors.join('; '),
        dto.employee_id,
        actor,
      );
      throw new BadRequestException({
        message: 'File validation failed',
        errors: validationResult.errors,
      });
    }

    const employee = await this.prisma.employees.findUnique({
      where: { id: dto.employee_id },
    });
    if (!employee) throw new NotFoundException('Employee not found');

    const uploaderEmployee = await this.prisma.employees.findUnique({
      where: { id: uploaderEmployeeId },
    });
    if (!uploaderEmployee)
      throw new NotFoundException('Uploader employee not found');

    const documentType = await this.prisma.document_types.findUnique({
      where: { id: dto.document_type_id },
    });
    if (!documentType) throw new NotFoundException('Document type not found');
    if (!documentType.is_active)
      throw new BadRequestException('Document type is not active');

    await this.fileSecurityService.checkDuplicateFile(
      validationResult.fileHash,
      dto.employee_id,
      dto.document_type_id,
    );

    const { filePath, relativePath } =
      await this.fileSecurityService.saveFileSecurely(
        file.buffer,
        validationResult.sanitizedFileName,
      );

    const existingDocument = await this.prisma.employee_documents.findFirst({
      where: {
        employee_id: dto.employee_id,
        document_type_id: dto.document_type_id,
        is_active: true,
      },
    });

    let document;

    try {
      if (existingDocument) {
        const latestVersion =
          await this.prisma.employee_document_versions.findFirst({
            where: { employee_document_id: existingDocument.id },
            orderBy: { version_number: 'desc' },
          });

        await this.prisma.employee_document_versions.create({
          data: {
            employee_document_id: existingDocument.id,
            version_number: (latestVersion?.version_number || 0) + 1,
            file_name: validationResult.sanitizedFileName,
            file_path: relativePath,
            uploaded_by_employee_id: uploaderEmployeeId,
          },
        });

        document = await this.prisma.employee_documents.update({
          where: { id: existingDocument.id },
          data: {
            file_name: validationResult.sanitizedFileName,
            file_path: relativePath,
            file_size: BigInt(file.size),
            mime_type: validationResult.detectedMimeType || file.mimetype,
            document_number: dto.document_number || null,
            issue_date: dto.issue_date ? new Date(dto.issue_date) : null,
            expiry_date: dto.expiry_date ? new Date(dto.expiry_date) : null,
            uploaded_by_employee_id: uploaderEmployeeId,
            upload_source: uploadSource,
            status: 'PENDING',
            remarks: dto.remarks || null,
            updated_at: new Date(),
          },
        });
      } else {
        document = await this.prisma.employee_documents.create({
          data: {
            employee_id: dto.employee_id,
            document_type_id: dto.document_type_id,
            file_name: validationResult.sanitizedFileName,
            file_path: relativePath,
            file_size: BigInt(file.size),
            mime_type: validationResult.detectedMimeType || file.mimetype,
            document_number: dto.document_number || null,
            issue_date: dto.issue_date ? new Date(dto.issue_date) : null,
            expiry_date: dto.expiry_date ? new Date(dto.expiry_date) : null,
            uploaded_by_employee_id: uploaderEmployeeId,
            upload_source: uploadSource,
            status: 'PENDING',
            remarks: dto.remarks || null,
            is_active: true,
          },
        });

        await this.prisma.employee_document_versions.create({
          data: {
            employee_document_id: document.id,
            version_number: 1,
            file_name: validationResult.sanitizedFileName,
            file_path: relativePath,
            uploaded_by_employee_id: uploaderEmployeeId,
          },
        });
      }

      // Sync with onboarding required documents
      await this.syncWithOnboarding(
        dto.employee_id,
        dto.document_type_id,
        document.id,
        'PENDING',
      );

      await this.auditService.log({
        userId: actor.userId,
        username: actor.username,
        action: existingDocument
          ? 'UPDATE_EMPLOYEE_DOCUMENT'
          : 'UPLOAD_EMPLOYEE_DOCUMENT',
        entityType: 'EMPLOYEE_DOCUMENT',
        entityId: document.id,
        newValues: {
          employee_id: dto.employee_id,
          document_type: documentType.name,
          file_name: validationResult.sanitizedFileName,
          file_hash: validationResult.fileHash,
          file_size: file.size,
          upload_source: uploadSource,
          uploaded_by_employee_id: uploaderEmployeeId,
          ip_address: actor.ipAddress,
        },
      });

      if (
        uploadSource === 'EMPLOYEE' &&
        uploaderEmployeeId === dto.employee_id
      ) {
        const employeeName =
          employee.full_name || `${employee.first_name} ${employee.last_name}`;

        await this.notificationsService.sendToHrAdminOnly({
          title: 'New Document Pending Review',
          message: `${employeeName} (${employee.employee_code}) has uploaded a ${documentType.name}. Please review and approve or reject.`,
          type: 'DOCUMENT',
          link: '/dashboard/hr/documents',
          entityType: 'EMPLOYEE_DOCUMENT',
          entityId: document.id,
        });
      }

      if (
        uploadSource === 'HR_ADMIN' &&
        uploaderEmployeeId !== dto.employee_id
      ) {
        await this.notificationsService.sendToEmployee({
          employeeId: dto.employee_id,
          title: 'Document Uploaded on Your Behalf',
          message: `HR has uploaded a ${documentType.name} document on your behalf. Status: Pending review.`,
          type: 'INFO',
          link: '/dashboard/user',
          entityType: 'EMPLOYEE_DOCUMENT',
          entityId: document.id,
        });
      }

      return document;
    } catch (error) {
      await this.fileSecurityService
        .deleteFileSecurely(filePath)
        .catch(() => {});
      throw error;
    }
  }

  // =========================
  // REVIEW DOCUMENT — with notifications + onboarding sync
  // =========================
  async review(
    id: string,
    dto: ReviewDocumentDto,
    actor: { userId?: string; username?: string },
  ) {
    const document = await this.prisma.employee_documents.findUnique({
      where: { id },
      include: {
        document_types: true,
        employees_employee_documents_employee_idToemployees: {
          select: {
            id: true,
            full_name: true,
            first_name: true,
            last_name: true,
          },
        },
      },
    });

    if (!document) {
      throw new NotFoundException('Document not found');
    }

    const updatedDocument = await this.prisma.employee_documents.update({
      where: { id },
      data: {
        status: dto.status,
        remarks: dto.remarks || document.remarks,
        updated_at: new Date(),
      },
    });

    const reviewerEmployeeId = actor.userId
      ? await this.resolveEmployeeId(actor.userId)
      : undefined;

    // Sync onboarding document state
    await this.syncWithOnboarding(
      document.employee_id,
      document.document_type_id,
      document.id,
      dto.status,
      {
        reviewerEmployeeId,
        remarks: dto.remarks || null,
      },
    );

    await this.auditService.log({
      userId: actor.userId,
      username: actor.username,
      action: `REVIEW_DOCUMENT_${dto.status}`,
      entityType: 'EMPLOYEE_DOCUMENT',
      entityId: id,
      oldValues: { status: document.status, remarks: document.remarks },
      newValues: { status: dto.status, remarks: dto.remarks },
    });

    try {
      const docTypeName = document.document_types?.name || 'Document';
      const employeeId =
        document.employees_employee_documents_employee_idToemployees?.id;

      if (employeeId) {
        if (dto.status === 'APPROVED') {
          await this.notificationsService.sendToEmployee({
            employeeId,
            title: 'Document Approved',
            message: `Your ${docTypeName} has been approved.${dto.remarks ? ` Remarks: "${dto.remarks}"` : ''}`,
            type: 'SUCCESS',
            link: null,
            entityType: 'EMPLOYEE_DOCUMENT',
            entityId: id,
          });
        } else if (dto.status === 'REJECTED') {
          await this.notificationsService.sendToEmployee({
            employeeId,
            title: 'Document Rejected — Action Required',
            message: `Your ${docTypeName} has been rejected. Reason: "${dto.remarks || 'No reason provided. Please contact HR.'}". Please re-upload a corrected version.`,
            type: 'ERROR',
            link: null,
            entityType: 'EMPLOYEE_DOCUMENT',
            entityId: id,
          });
        }
      }
    } catch (notifError) {
      console.error('Failed to send review notification:', notifError);
    }

    return updatedDocument;
  }

  // =========================
  // GET PREVIEW TOKEN — strict ownership
  // =========================
  async getPreviewToken(
    documentId: string,
    requestingEmployeeId: string,
    isHrAdmin: boolean,
  ): Promise<{
    token: string;
    expiresAt: Date;
    mimeType: string;
    fileName: string;
  }> {
    const document = await this.prisma.employee_documents.findUnique({
      where: { id: documentId },
      select: {
        employee_id: true,
        is_active: true,
        mime_type: true,
        file_name: true,
      },
    });

    if (!document || !document.is_active) {
      throw new NotFoundException('Document not found');
    }

    if (!isHrAdmin && document.employee_id !== requestingEmployeeId) {
      await this.auditService.log({
        userId: requestingEmployeeId,
        action: 'UNAUTHORIZED_PREVIEW_ATTEMPT',
        entityType: 'EMPLOYEE_DOCUMENT',
        entityId: documentId,
        newValues: {
          requestingEmployeeId,
          documentOwnerEmployeeId: document.employee_id,
          timestamp: new Date().toISOString(),
        },
      });
      throw new ForbiddenException('You do not have access to this document');
    }

    const token = this.fileSecurityService.generateSignedDownloadToken(
      documentId,
      requestingEmployeeId,
      15,
    );

    return {
      token,
      expiresAt: new Date(Date.now() + 15 * 60 * 1000),
      mimeType: document.mime_type || 'application/octet-stream',
      fileName: document.file_name,
    };
  }

  // =========================
  // GET DOWNLOAD TOKEN — strict ownership
  // =========================
  async getDownloadToken(
    documentId: string,
    requestingEmployeeId: string,
    isHrAdmin: boolean,
  ): Promise<{ token: string; expiresAt: Date }> {
    const document = await this.prisma.employee_documents.findUnique({
      where: { id: documentId },
      select: { employee_id: true, is_active: true },
    });

    if (!document || !document.is_active) {
      throw new NotFoundException('Document not found');
    }

    if (!isHrAdmin && document.employee_id !== requestingEmployeeId) {
      await this.auditService.log({
        userId: requestingEmployeeId,
        action: 'UNAUTHORIZED_DOWNLOAD_ATTEMPT',
        entityType: 'EMPLOYEE_DOCUMENT',
        entityId: documentId,
        newValues: {
          requestingEmployeeId,
          documentOwnerEmployeeId: document.employee_id,
          timestamp: new Date().toISOString(),
        },
      });
      throw new ForbiddenException('You do not have access to this document');
    }

    const token = this.fileSecurityService.generateSignedDownloadToken(
      documentId,
      requestingEmployeeId,
      15,
    );

    return {
      token,
      expiresAt: new Date(Date.now() + 15 * 60 * 1000),
    };
  }

  // =========================
  // DOWNLOAD FILE
  // =========================
  async downloadFile(
    token: string,
  ): Promise<{ buffer: Buffer; fileName: string; mimeType: string }> {
    const payload = this.fileSecurityService.verifySignedDownloadToken(token);

    if (!payload) {
      throw new ForbiddenException('Invalid or expired download token');
    }

    const document = await this.prisma.employee_documents.findUnique({
      where: { id: payload.documentId },
    });

    if (!document || !document.is_active) {
      throw new NotFoundException('Document not found');
    }

    const fullPath = join(FILE_UPLOAD_CONFIG.UPLOAD_DIR, document.file_path);

    try {
      const buffer = await fs.readFile(fullPath);
      return {
        buffer,
        fileName: document.file_name,
        mimeType: document.mime_type || 'application/octet-stream',
      };
    } catch (error) {
      throw new NotFoundException('File not found on disk');
    }
  }

  // =========================
  // DELETE DOCUMENT
  // =========================
  async delete(id: string, actor: { userId?: string; username?: string }) {
    const document = await this.prisma.employee_documents.findUnique({
      where: { id },
    });

    if (!document) throw new NotFoundException('Document not found');

    const updatedDocument = await this.prisma.employee_documents.update({
      where: { id },
      data: { is_active: false, updated_at: new Date() },
    });

    await this.auditService.log({
      userId: actor.userId,
      username: actor.username,
      action: 'DELETE_EMPLOYEE_DOCUMENT',
      entityType: 'EMPLOYEE_DOCUMENT',
      entityId: id,
      oldValues: { is_active: true },
      newValues: { is_active: false },
    });

    return updatedDocument;
  }

  // =========================
  // GET PENDING REVIEW
  // =========================
  async getPendingReview() {
    return this.prisma.employee_documents.findMany({
      where: {
        status: 'PENDING',
        is_active: true,
        employees_employee_documents_employee_idToemployees: {
          NOT: {
            users: {
              is: {
                roles: {
                  code: { in: ['SUPER_ADMIN', 'SYSTEM_ADMIN', 'SYS_ADMIN'] },
                },
              },
            },
          },
        },
      },
      include: {
        document_types: true,
        employees_employee_documents_employee_idToemployees: {
          select: {
            id: true,
            employee_code: true,
            first_name: true,
            last_name: true,
            full_name: true,
          },
        },
        employees_employee_documents_uploaded_by_employee_idToemployees: {
          select: { id: true, full_name: true },
        },
      },
      orderBy: { created_at: 'asc' },
    });
  }

  // =========================
  // GET STATISTICS
  // =========================
  async getStatistics() {
    const [total, pending, approved, rejected] = await Promise.all([
      this.prisma.employee_documents.count({ where: { is_active: true } }),
      this.prisma.employee_documents.count({
        where: { status: 'PENDING', is_active: true },
      }),
      this.prisma.employee_documents.count({
        where: { status: 'APPROVED', is_active: true },
      }),
      this.prisma.employee_documents.count({
        where: { status: 'REJECTED', is_active: true },
      }),
    ]);
    return { total, pending, approved, rejected };
  }

  // =========================
  // GET EMPLOYEES FOR UPLOAD
  // =========================
  async getEmployeesForUpload() {
    return this.prisma.employees.findMany({
      where: {
        is_active: true,
        NOT: {
          users: {
            is: {
              roles: {
                code: { in: ['SUPER_ADMIN', 'SYSTEM_ADMIN', 'SYS_ADMIN'] },
              },
            },
          },
        },
      },
      select: {
        id: true,
        employee_code: true,
        first_name: true,
        last_name: true,
        full_name: true,
        email: true,
      },
      orderBy: { full_name: 'asc' },
    });
  }

  // =========================
  // GET APPROVED DOCUMENTS (FOR HR ADMIN SEARCH)
  // =========================
  async findApproved(params?: { search?: string; document_type_id?: string }) {
    const whereClause: any = {
      status: 'APPROVED',
      is_active: true,
    };

    if (params?.document_type_id) {
      whereClause.document_type_id = params.document_type_id;
    }

    if (params?.search && params.search.trim()) {
      const searchTerm = params.search.trim();
      whereClause.OR = [
        { file_name: { contains: searchTerm, mode: 'insensitive' } },
        { document_number: { contains: searchTerm, mode: 'insensitive' } },
        { remarks: { contains: searchTerm, mode: 'insensitive' } },
        {
          employees_employee_documents_employee_idToemployees: {
            OR: [
              { full_name: { contains: searchTerm, mode: 'insensitive' } },
              { employee_code: { contains: searchTerm, mode: 'insensitive' } },
              { email: { contains: searchTerm, mode: 'insensitive' } },
            ],
          },
        },
      ];
    }

    return this.prisma.employee_documents.findMany({
      where: whereClause,
      include: {
        employees_employee_documents_employee_idToemployees: {
          select: {
            id: true,
            employee_code: true,
            first_name: true,
            last_name: true,
            full_name: true,
            email: true,
          },
        },
        document_types: {
          select: {
            id: true,
            name: true,
            code: true,
          },
        },
        employees_employee_documents_uploaded_by_employee_idToemployees: {
          select: {
            id: true,
            full_name: true,
            employee_code: true,
          },
        },
      },
      orderBy: { created_at: 'desc' },
    });
  }
}