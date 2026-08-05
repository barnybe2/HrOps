// service-requests.service.ts
import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { promises as fs } from 'fs';
import { join, extname } from 'path';
import { randomUUID } from 'crypto';
import { Prisma } from '@prisma/client';

import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { NotificationsService } from '../hr-notifications/notifications.service';
import { CreateServiceRequestDto } from './dto/create-service-request.dto';
import { ReviewServiceRequestDto } from './dto/review-service-request.dto';
import { RevokeServiceRequestDto } from './dto/revoke-service-request.dto';
import { RevocationReviewDto } from './dto/revocation-review.dto';
import { DocumentGeneratorService } from '../document-generator/document-generator.service';
import {
  getUserInputFieldsForServiceType,
  UserInputField,
} from '../document-generator/template-variables.config';

const HR_HEAD_POSITION_CODE = 'HHC';
const DOCUMENT_REF_PREFIX = 'MCE/HR';

// ========== NOTIFICATION LINK CONSTANTS ==========
// All links must match the Next.js app/dashboard/ routing structure
const LINK_HR_SERVICE_MANAGEMENT = '/dashboard/hr/service-management';
const LINK_USER_SERVICES = '/dashboard/user/services';

const REVOCATION_LETTER_UPLOAD_DIR =
  process.env.REVOCATION_LETTER_UPLOAD_DIR || './uploads/revocation-letters';
const GENERATED_DOCS_UPLOAD_DIR =
  process.env.GENERATED_DOCS_DIR || './uploads/generated-documents';

const REVOCATION_LETTER_MIMETYPES = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
];
const REVOCATION_LETTER_MAX_BYTES = 10 * 1024 * 1024;

const ACTIVE_DOCUMENT_STATUSES = ['COMPLETED', 'APPROVED'];
const IN_PROGRESS_STATUSES = [
  'PENDING',
  'PENDING_HR_HEAD',
  'PENDING_REVOCATION',
];

@Injectable()
export class ServiceRequestsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
    private readonly notificationsService: NotificationsService,
    private readonly documentGeneratorService: DocumentGeneratorService,
  ) {}

  private generateReferenceNumber(): string {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const random = randomUUID().slice(0, 8).toUpperCase();
    return `SR-${year}${month}-${random}`;
  }

  private async generateAutoDocumentNumber(): Promise<string> {
    const currentYear = new Date().getFullYear();

    const result = await this.prisma.$queryRaw<Array<{ last_number: number }>>`
      INSERT INTO hr.document_reference_counters (id, prefix, year, last_number, created_at, updated_at)
      VALUES (gen_random_uuid(), ${DOCUMENT_REF_PREFIX}, ${currentYear}, 1, NOW(), NOW())
      ON CONFLICT (prefix, year)
      DO UPDATE SET
        last_number = hr.document_reference_counters.last_number + 1,
        updated_at = NOW()
      RETURNING last_number
    `;

    const nextNumber = result[0].last_number;
    const paddedNumber = String(nextNumber).padStart(5, '0');
    return `${DOCUMENT_REF_PREFIX}/${paddedNumber}/${currentYear}`;
  }

  private validateUserProvidedData(
    data: Record<string, any> | undefined,
    fields: UserInputField[],
  ): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (!fields || fields.length === 0) {
      return { isValid: true, errors: [] };
    }

    if (!data) {
      const requiredFields = fields.filter((f) => f.required);
      if (requiredFields.length > 0) {
        errors.push(
          `Missing required fields: ${requiredFields.map((f) => f.label).join(', ')}`,
        );
      }
      return { isValid: errors.length === 0, errors };
    }

    for (const field of fields) {
      const value = data[field.key];

      if (
        field.required &&
        (value === undefined || value === null || value === '')
      ) {
        errors.push(`${field.label} is required`);
        continue;
      }

      if (value === undefined || value === null || value === '') {
        continue;
      }

      if (field.type === 'number') {
        const num = Number(value);
        if (isNaN(num)) {
          errors.push(`${field.label} must be a valid number`);
        } else if (
          field.validation?.min !== undefined &&
          num < field.validation.min
        ) {
          errors.push(
            `${field.label} must be at least ${field.validation.min}`,
          );
        } else if (
          field.validation?.max !== undefined &&
          num > field.validation.max
        ) {
          errors.push(`${field.label} must be at most ${field.validation.max}`);
        }
      }

      if (field.type === 'email') {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(String(value))) {
          errors.push(`${field.label} must be a valid email address`);
        }
      }

      if (field.type === 'date') {
        const date = new Date(value);
        if (isNaN(date.getTime())) {
          errors.push(`${field.label} must be a valid date`);
        }
      }

      if (field.maxLength && String(value).length > field.maxLength) {
        errors.push(
          `${field.label} must not exceed ${field.maxLength} characters`,
        );
      }

      if (
        field.validation?.minLength &&
        String(value).length < field.validation.minLength
      ) {
        errors.push(
          `${field.label} must be at least ${field.validation.minLength} characters`,
        );
      }

      if (field.validation?.pattern) {
        const regex = new RegExp(field.validation.pattern);
        if (!regex.test(String(value))) {
          errors.push(`${field.label} format is invalid`);
        }
      }

      if (field.type === 'select' && field.options) {
        const validValues = field.options.map((o) => o.value);
        if (!validValues.includes(String(value))) {
          errors.push(`${field.label} has an invalid selection`);
        }
      }
    }

    return { isValid: errors.length === 0, errors };
  }

  private async isHrHead(employeeId: string): Promise<boolean> {
    if (!employeeId) return false;

    const employee = await this.prisma.employees.findUnique({
      where: { id: employeeId },
      select: {
        current_position_id: true,
        positions: {
          select: { code: true },
        },
      },
    });

    return employee?.positions?.code === HR_HEAD_POSITION_CODE;
  }

  // =========================
  // GET ALL REQUESTS (HR Admin)
  // =========================
  async findAll(filters?: {
    status?: string;
    serviceTypeId?: string;
    employeeId?: string;
  }) {
    return this.prisma.service_requests.findMany({
      where: {
        ...(filters?.status && { status: filters.status }),
        ...(filters?.serviceTypeId && {
          service_type_id: filters.serviceTypeId,
        }),
        ...(filters?.employeeId && { employee_id: filters.employeeId }),
      },
      include: {
        service_types: {
          select: {
            id: true,
            name: true,
            code: true,
            requires_approval: true,
            auto_generate: true,
            requires_hr_function_head_approval: true,
          },
        },
        document_templates: {
          select: {
            id: true,
            template_name: true,
            template_code: true,
            requires_user_input: true,
          },
        },
        employees_service_requests_employee_idToemployees: {
          select: {
            id: true,
            employee_code: true,
            full_name: true,
            email: true,
          },
        },
        employees_service_requests_approved_by_employee_idToemployees: {
          select: { id: true, full_name: true },
        },
      },
      orderBy: { requested_at: 'desc' },
    });
  }

  // =========================
  // GET MY REQUESTS (Employee)
  // =========================
  async findMyRequests(employeeId: string) {
    return this.prisma.service_requests.findMany({
      where: { employee_id: employeeId },
      include: {
        service_types: {
          select: { id: true, name: true, code: true },
        },
        document_templates: {
          select: { id: true, template_name: true, requires_user_input: true },
        },
      },
      orderBy: { requested_at: 'desc' },
    });
  }

  // =========================
  // GET PENDING REQUESTS (HR Admin)
  // =========================
  async findPending() {
    return this.prisma.service_requests.findMany({
      where: {
        status: { in: ['PENDING', 'PENDING_HR_HEAD', 'PENDING_REVOCATION'] },
      },
      include: {
        service_types: {
          select: {
            id: true,
            name: true,
            code: true,
            requires_hr_function_head_approval: true,
            auto_generate: true,
            requires_approval: true,
          },
        },
        document_templates: {
          select: { id: true, template_name: true, requires_user_input: true },
        },
        employees_service_requests_employee_idToemployees: {
          select: { id: true, employee_code: true, full_name: true },
        },
      },
      orderBy: { requested_at: 'asc' },
    });
  }

  // =========================
  // GET COMPLETED REQUESTS FOR EMPLOYEE
  // =========================
  async findCompletedForEmployee(employeeId: string) {
    return this.prisma.service_requests.findMany({
      where: { employee_id: employeeId, status: 'COMPLETED' },
      include: {
        service_types: {
          select: {
            id: true,
            name: true,
            code: true,
            requires_previous_revocation: true,
          },
        },
        document_templates: {
          select: { id: true, template_name: true },
        },
      },
      orderBy: { completed_at: 'desc' },
    });
  }

  // =========================
  // GET ONE REQUEST
  // =========================
  async findOne(
    id: string,
    requestingEmployeeId?: string,
    isHrAdmin?: boolean,
  ) {
    const request = await this.prisma.service_requests.findUnique({
      where: { id },
      include: {
        service_types: true,
        document_templates: true,
        employees_service_requests_employee_idToemployees: {
          select: {
            id: true,
            employee_code: true,
            full_name: true,
            email: true,
          },
        },
        employees_service_requests_approved_by_employee_idToemployees: {
          select: { id: true, full_name: true },
        },
        employees_service_requests_revoked_by_employee_idToemployees: {
          select: { id: true, full_name: true },
        },
      },
    });

    if (!request) {
      throw new NotFoundException('Service request not found');
    }

    if (
      !isHrAdmin &&
      requestingEmployeeId &&
      request.employee_id !== requestingEmployeeId
    ) {
      throw new ForbiddenException('You do not have access to this request');
    }

    return request;
  }

  // =========================
  // CREATE SERVICE REQUEST (Employee)
  // =========================
  async create(
    dto: CreateServiceRequestDto,
    actor: { userId?: string; username?: string; employeeId?: string },
  ) {
    if (!actor.employeeId) {
      throw new BadRequestException('Employee ID is required');
    }

    const serviceType = await this.prisma.service_types.findUnique({
      where: { id: dto.service_type_id },
    });

    if (!serviceType || !serviceType.is_active) {
      throw new NotFoundException('Service type not found or inactive');
    }

    const employee = await this.prisma.employees.findUnique({
      where: { id: actor.employeeId },
      select: { id: true, full_name: true, employee_code: true },
    });

    if (!employee) {
      throw new NotFoundException('Employee not found');
    }

    if (serviceType.requires_previous_revocation) {
      const existingActiveDocument =
        await this.prisma.service_requests.findFirst({
          where: {
            employee_id: actor.employeeId,
            service_type_id: dto.service_type_id,
            status: { in: ACTIVE_DOCUMENT_STATUSES },
          },
        });

      if (existingActiveDocument) {
        throw new BadRequestException(
          'You must revoke your existing document of this type before requesting a new one. Please request revocation first.',
        );
      }
    }

    if (!serviceType.allow_multiple_active_requests) {
      const existingInProgress = await this.prisma.service_requests.findFirst({
        where: {
          employee_id: actor.employeeId,
          service_type_id: dto.service_type_id,
          status: { in: IN_PROGRESS_STATUSES },
        },
      });

      if (existingInProgress) {
        throw new BadRequestException(
          'You already have a pending or in-progress request for this service. Please wait for it to be completed or revoked.',
        );
      }
    }

    let templateId = dto.document_template_id;
    let templateData: {
      id: string;
      requires_user_input: boolean | null;
      user_input_fields: Prisma.JsonValue;
    } | null = null;

    if (templateId) {
      templateData = await this.prisma.document_templates.findUnique({
        where: { id: templateId },
        select: {
          id: true,
          requires_user_input: true,
          user_input_fields: true,
        },
      });
    } else {
      templateData = await this.prisma.document_templates.findFirst({
        where: {
          service_type_id: dto.service_type_id,
          is_active: true,
          is_default: true,
        },
        select: {
          id: true,
          requires_user_input: true,
          user_input_fields: true,
        },
      });
      templateId = templateData?.id;
    }

    const userProvidedData: Record<string, any> | undefined =
      dto.user_provided_data;

    let requiredInputFields: UserInputField[] = [];

    if (
      templateData?.requires_user_input &&
      templateData.user_input_fields &&
      Array.isArray(templateData.user_input_fields) &&
      (templateData.user_input_fields as unknown[]).length > 0
    ) {
      requiredInputFields =
        templateData.user_input_fields as unknown as UserInputField[];
    } else {
      requiredInputFields = getUserInputFieldsForServiceType(serviceType.code);
    }

    if (requiredInputFields.length > 0) {
      const validation = this.validateUserProvidedData(
        dto.user_provided_data,
        requiredInputFields,
      );
      if (!validation.isValid) {
        throw new BadRequestException(
          `Validation failed: ${validation.errors.join('; ')}`,
        );
      }
    }

    // =========================
    // AUTO-GENERATE FLOW
    // =========================
    if (serviceType.auto_generate) {
      const autoDocumentNumber = await this.generateAutoDocumentNumber();

      const request = await this.prisma.service_requests.create({
        data: {
          employee_id: actor.employeeId,
          service_type_id: dto.service_type_id,
          document_template_id: templateId,
          purpose: dto.purpose,
          request_reference: this.generateReferenceNumber(),
          status: 'APPROVED',
          document_number: autoDocumentNumber,
          valid_from: new Date(),
          valid_to: serviceType.validity_period_days
            ? new Date(
                Date.now() +
                  serviceType.validity_period_days * 24 * 60 * 60 * 1000,
              )
            : null,
          approved_at: new Date(),
          user_provided_data: userProvidedData
            ? (JSON.parse(
                JSON.stringify(userProvidedData),
              ) as Prisma.InputJsonValue)
            : Prisma.JsonNull,
        },
        include: {
          service_types: { select: { id: true, name: true, code: true } },
        },
      });

      await this.auditService.log({
        userId: actor.userId,
        username: actor.username,
        action: 'CREATE_SERVICE_REQUEST_AUTO',
        entityType: 'SERVICE_REQUEST',
        entityId: request.id,
        newValues: {
          service_type: serviceType.name,
          purpose: dto.purpose,
          reference: request.request_reference,
          document_number: autoDocumentNumber,
          auto_generated: true,
        },
      });

      try {
        await this.documentGeneratorService.generateDocument(request.id, actor);

        await this.notificationsService.sendToEmployee({
          employeeId: actor.employeeId,
          title: '✅ Document Ready for Download',
          message: `Your ${serviceType.name} document has been automatically generated and is ready for download. Reference: ${autoDocumentNumber}`,
          type: 'SUCCESS',
          link: LINK_USER_SERVICES,
          entityType: 'SERVICE_REQUEST',
          entityId: request.id,
        });
      } catch (genError) {
        console.error('Auto-generation failed:', genError);

        await this.notificationsService.sendToHrAdminOnly({
          title: '⚠️ Auto Document Generation Failed — Action Required',
          message: `Failed to auto-generate ${serviceType.name} for ${employee.full_name} (${employee.employee_code}). Reference: ${request.request_reference}. Please generate manually.`,
          type: 'ACTION_REQUIRED',
          link: LINK_HR_SERVICE_MANAGEMENT,
          entityType: 'SERVICE_REQUEST',
          entityId: request.id,
        });

        await this.notificationsService.sendToEmployee({
          employeeId: actor.employeeId,
          title: 'ℹ️ Document Generation In Progress',
          message: `Your ${serviceType.name} request has been approved (Ref: ${autoDocumentNumber}). HR will generate the document shortly.`,
          type: 'INFO',
          link: LINK_USER_SERVICES,
          entityType: 'SERVICE_REQUEST',
          entityId: request.id,
        });
      }

      await this.notificationsService.sendToHrAdminOnly({
        title: '📋 Auto-Generated Service Request',
        message: `${employee.full_name} (${employee.employee_code}) requested "${serviceType.name}" — auto-approved and generated. Ref: ${autoDocumentNumber}`,
        type: 'INFO',
        link: LINK_HR_SERVICE_MANAGEMENT,
        entityType: 'SERVICE_REQUEST',
        entityId: request.id,
      });

      return request;
    }

    // =========================
    // MANUAL APPROVAL FLOW
    // =========================
    const request = await this.prisma.service_requests.create({
      data: {
        employee_id: actor.employeeId,
        service_type_id: dto.service_type_id,
        document_template_id: templateId,
        purpose: dto.purpose,
        request_reference: this.generateReferenceNumber(),
        status: 'PENDING',
        user_provided_data: userProvidedData
          ? (JSON.parse(
              JSON.stringify(userProvidedData),
            ) as Prisma.InputJsonValue)
          : Prisma.JsonNull,
      },
      include: {
        service_types: { select: { id: true, name: true, code: true } },
      },
    });

    await this.auditService.log({
      userId: actor.userId,
      username: actor.username,
      action: 'CREATE_SERVICE_REQUEST',
      entityType: 'SERVICE_REQUEST',
      entityId: request.id,
      newValues: {
        service_type: serviceType.name,
        purpose: dto.purpose,
        reference: request.request_reference,
        has_user_provided_data: !!userProvidedData,
      },
    });

    await this.notificationsService.sendToHrAdminOnly({
      title: '📋 New Service Request — Action Required',
      message: `${employee.full_name} (${employee.employee_code}) has submitted a new "${serviceType.name}" request. Reference: ${request.request_reference}`,
      type: 'ACTION_REQUIRED',
      link: LINK_HR_SERVICE_MANAGEMENT,
      entityType: 'SERVICE_REQUEST',
      entityId: request.id,
    });

    return request;
  }

  // =========================
  // REVIEW REQUEST (HR Admin)
  // =========================
  async review(
    id: string,
    dto: ReviewServiceRequestDto,
    actor: { userId?: string; username?: string; employeeId?: string },
  ) {
    const request = await this.prisma.service_requests.findUnique({
      where: { id },
      include: {
        service_types: true,
        employees_service_requests_employee_idToemployees: {
          select: { id: true, full_name: true },
        },
      },
    });

    if (!request) {
      throw new NotFoundException('Service request not found');
    }

    if (!['PENDING', 'PENDING_HR_HEAD'].includes(request.status)) {
      throw new BadRequestException('This request cannot be reviewed');
    }

    // GUARD: If PENDING_HR_HEAD, only HR Head can approve
    if (request.status === 'PENDING_HR_HEAD' && dto.status === 'APPROVED') {
      if (!actor.employeeId) {
        throw new ForbiddenException(
          'Unable to verify your identity. Employee ID is required.',
        );
      }
      const isHead = await this.isHrHead(actor.employeeId);
      if (!isHead) {
        throw new ForbiddenException(
          'Only the HR Function Head can approve this request. It has been forwarded for their review.',
        );
      }
    }

    // Auto-generate document number for approval
    let documentNumber = dto.document_number;
    if (dto.status === 'APPROVED') {
      documentNumber = await this.generateAutoDocumentNumber();
    }

    if (dto.status === 'REJECTED' && !dto.rejection_reason?.trim()) {
      throw new BadRequestException('Rejection reason is required');
    }

    const validFrom = dto.valid_from ? new Date(dto.valid_from) : new Date();
    let validTo = dto.valid_to ? new Date(dto.valid_to) : null;

    if (!validTo && request.service_types.validity_period_days) {
      validTo = new Date(validFrom);
      validTo.setDate(
        validTo.getDate() + request.service_types.validity_period_days,
      );
    }

    const updateData: any = {
      status: dto.status,
      approved_by_employee_id:
        dto.status === 'APPROVED' ? actor.employeeId : null,
      approved_at: dto.status === 'APPROVED' ? new Date() : null,
      rejection_reason: dto.status === 'REJECTED' ? dto.rejection_reason : null,
    };

    if (dto.status === 'APPROVED') {
      updateData.document_number = documentNumber;
      updateData.valid_from = validFrom;
      updateData.valid_to = validTo;
    }

    const updated = await this.prisma.service_requests.update({
      where: { id },
      data: updateData,
    });

    // Auto-generate document after approval
    if (dto.status === 'APPROVED') {
      try {
        await this.documentGeneratorService.generateDocument(id, actor);

        const employeeId =
          request.employees_service_requests_employee_idToemployees?.id;
        if (employeeId) {
          await this.notificationsService.sendToEmployee({
            employeeId,
            title: '✅ Document Ready for Download',
            message: `Your ${request.service_types.name} document has been generated and is ready for download. Reference: ${documentNumber}`,
            type: 'SUCCESS',
            link: LINK_USER_SERVICES,
            entityType: 'SERVICE_REQUEST',
            entityId: id,
          });
        }
      } catch (genError) {
        console.error('Document generation failed after approval:', genError);

        await this.notificationsService.sendToHrAdminOnly({
          title: '⚠️ Document Generation Failed — Action Required',
          message: `Failed to generate document for request ${request.request_reference}. Please generate manually.`,
          type: 'ACTION_REQUIRED',
          link: LINK_HR_SERVICE_MANAGEMENT,
          entityType: 'SERVICE_REQUEST',
          entityId: id,
        });

        const employeeId =
          request.employees_service_requests_employee_idToemployees?.id;
        if (employeeId) {
          await this.notificationsService.sendToEmployee({
            employeeId,
            title: '✅ Service Request Approved',
            message: `Your request for "${request.service_types.name}" has been approved. Reference: ${documentNumber}. Your document will be generated shortly.`,
            type: 'SUCCESS',
            link: LINK_USER_SERVICES,
            entityType: 'SERVICE_REQUEST',
            entityId: id,
          });
        }
      }
    }

    await this.auditService.log({
      userId: actor.userId,
      username: actor.username,
      action: `REVIEW_SERVICE_REQUEST_${dto.status}`,
      entityType: 'SERVICE_REQUEST',
      entityId: id,
      oldValues: { status: request.status },
      newValues: {
        status: dto.status,
        rejection_reason: dto.rejection_reason,
        document_number: documentNumber,
      },
    });

    const employeeId =
      request.employees_service_requests_employee_idToemployees?.id;

    if (employeeId) {
      if (dto.status === 'REJECTED') {
        await this.notificationsService.sendToEmployee({
          employeeId,
          title: '❌ Service Request Rejected',
          message: `Your request for "${request.service_types.name}" has been rejected. Reason: "${dto.rejection_reason || 'No reason provided'}"`,
          type: 'ERROR',
          link: LINK_USER_SERVICES,
          entityType: 'SERVICE_REQUEST',
          entityId: id,
        });
      } else if (dto.status === 'PENDING_HR_HEAD') {
        await this.notificationsService.sendToEmployee({
          employeeId,
          title: 'ℹ️ Request Forwarded for Approval',
          message: `Your request for "${request.service_types.name}" has been forwarded to the HR Head for final approval.`,
          type: 'INFO',
          link: LINK_USER_SERVICES,
          entityType: 'SERVICE_REQUEST',
          entityId: id,
        });

        await this.notificationsService.sendToPosition({
          positionCode: HR_HEAD_POSITION_CODE,
          roleCode: 'HR_ADMIN',
          title: '📋 Service Request Needs Your Approval — Action Required',
          message: `A "${request.service_types.name}" request has been forwarded for your final approval. Reference: ${request.request_reference}`,
          type: 'ACTION_REQUIRED',
          link: LINK_HR_SERVICE_MANAGEMENT,
          entityType: 'SERVICE_REQUEST',
          entityId: id,
        });
      }
    }

    return updated;
  }

  // =========================
  // REQUEST REVOCATION (Employee)
  // =========================
  async requestRevocation(
    dto: RevokeServiceRequestDto,
    file: Express.Multer.File | undefined,
    actor: { userId?: string; username?: string; employeeId?: string },
  ) {
    if (!actor.employeeId) {
      throw new BadRequestException('Employee ID is required');
    }

    if (!file) {
      throw new BadRequestException(
        'Please upload a revocation letter (PDF, DOC, or DOCX).',
      );
    }

    if (file.size > REVOCATION_LETTER_MAX_BYTES) {
      throw new BadRequestException(
        `Revocation letter exceeds the ${REVOCATION_LETTER_MAX_BYTES / (1024 * 1024)} MB size limit.`,
      );
    }

    if (!REVOCATION_LETTER_MIMETYPES.includes(file.mimetype)) {
      throw new BadRequestException(
        'Invalid file type. Please upload a PDF, DOC, or DOCX file.',
      );
    }

    const request = await this.prisma.service_requests.findUnique({
      where: { id: dto.service_request_id },
      include: {
        service_types: true,
        employees_service_requests_employee_idToemployees: {
          select: { id: true, full_name: true, employee_code: true },
        },
      },
    });

    if (!request) {
      throw new NotFoundException('Service request not found');
    }

    if (request.employee_id !== actor.employeeId) {
      throw new ForbiddenException(
        'You can only request revocation of your own documents',
      );
    }

    if (request.status !== 'COMPLETED' && request.status !== 'APPROVED') {
      throw new BadRequestException(
        'Only completed or approved requests can be submitted for revocation',
      );
    }

    await fs.mkdir(REVOCATION_LETTER_UPLOAD_DIR, { recursive: true });

    const rawExt = extname(file.originalname).replace('.', '').toLowerCase();
    const fileExt = rawExt || 'pdf';
    const safeOriginal = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
    const storedName = `rev_${request.id}_${Date.now()}_${randomUUID()}.${fileExt}`;
    const storedPath = join(REVOCATION_LETTER_UPLOAD_DIR, storedName);

    try {
      await fs.writeFile(storedPath, file.buffer);
    } catch (err) {
      console.error('Failed to persist revocation letter:', err);
      throw new BadRequestException(
        'Failed to save the revocation letter. Please try again.',
      );
    }

    const updated = await this.prisma.service_requests.update({
      where: { id: dto.service_request_id },
      data: {
        status: 'PENDING_REVOCATION',
        revocation_reason: null,
        revocation_letter_name: safeOriginal,
        revocation_letter_path: storedName,
        revocation_letter_uploaded_at: new Date(),
      },
    });

    await this.auditService.log({
      userId: actor.userId,
      username: actor.username,
      action: 'REQUEST_REVOCATION_WITH_LETTER',
      entityType: 'SERVICE_REQUEST',
      entityId: dto.service_request_id,
      newValues: {
        status: 'PENDING_REVOCATION',
        revocation_letter_name: safeOriginal,
        revocation_letter_path: storedName,
        size_bytes: file.size,
        mimetype: file.mimetype,
      },
    });

    const employee = request.employees_service_requests_employee_idToemployees;

    await this.notificationsService.sendToHrAdminOnly({
      title: '📎 Revocation Request with Letter — Action Required',
      message: `${employee?.full_name} (${employee?.employee_code}) has uploaded a revocation letter for their "${request.service_types.name}" document. Reference: ${request.request_reference}`,
      type: 'ACTION_REQUIRED',
      link: LINK_HR_SERVICE_MANAGEMENT,
      entityType: 'SERVICE_REQUEST',
      entityId: dto.service_request_id,
    });

    await this.notificationsService.sendToEmployee({
      employeeId: actor.employeeId,
      title: 'ℹ️ Revocation Request Submitted',
      message: `Your revocation letter for "${request.service_types.name}" has been submitted and is pending HR review. Your document remains active until HR approves. Reference: ${request.request_reference}`,
      type: 'INFO',
      link: LINK_USER_SERVICES,
      entityType: 'SERVICE_REQUEST',
      entityId: dto.service_request_id,
    });

    return updated;
  }

  // =========================
  // REVIEW REVOCATION (HR Admin — any HR admin can approve, no HR Head needed)
  // =========================
  async reviewRevocation(
    id: string,
    dto: RevocationReviewDto,
    actor: { userId?: string; username?: string; employeeId?: string },
  ) {
    const request = await this.prisma.service_requests.findUnique({
      where: { id },
      include: {
        service_types: true,
        employees_service_requests_employee_idToemployees: {
          select: { id: true, full_name: true, employee_code: true },
        },
      },
    });

    if (!request) {
      throw new NotFoundException('Service request not found');
    }

    if (request.status !== 'PENDING_REVOCATION') {
      throw new BadRequestException(
        'This request is not pending revocation review',
      );
    }

    const employee = request.employees_service_requests_employee_idToemployees;

    if (dto.action === 'APPROVE') {
      await this.prisma.service_requests.update({
        where: { id },
        data: {
          status: 'REVOKED',
          revoked_by_employee_id: actor.employeeId,
          revoked_at: new Date(),
        },
      });

      await this.auditService.log({
        userId: actor.userId,
        username: actor.username,
        action: 'APPROVE_REVOCATION',
        entityType: 'SERVICE_REQUEST',
        entityId: id,
        oldValues: {
          status: 'PENDING_REVOCATION',
          revocation_letter_name: request.revocation_letter_name,
          revocation_letter_path: request.revocation_letter_path,
        },
        newValues: { status: 'REVOKED' },
      });

      if (employee?.id) {
        await this.notificationsService.sendToEmployee({
          employeeId: employee.id,
          title: '✅ Revocation Approved',
          message: `Your revocation request for "${request.service_types.name}" has been approved. The document has been revoked. You can now request a new document if needed. Reference: ${request.request_reference}`,
          type: 'SUCCESS',
          link: LINK_USER_SERVICES,
          entityType: 'SERVICE_REQUEST',
          entityId: id,
        });
      }

      return { message: 'Revocation approved successfully', status: 'REVOKED' };
    }

    // REJECT branch
    await this.prisma.service_requests.update({
      where: { id },
      data: {
        status: 'COMPLETED',
        revocation_reason: dto.rejection_reason || null,
      },
    });

    await this.auditService.log({
      userId: actor.userId,
      username: actor.username,
      action: 'REJECT_REVOCATION',
      entityType: 'SERVICE_REQUEST',
      entityId: id,
      oldValues: {
        status: 'PENDING_REVOCATION',
        revocation_letter_name: request.revocation_letter_name,
        revocation_letter_path: request.revocation_letter_path,
      },
      newValues: {
        status: 'COMPLETED',
        rejection_reason: dto.rejection_reason,
      },
    });

    if (employee?.id) {
      await this.notificationsService.sendToEmployee({
        employeeId: employee.id,
        title: '❌ Revocation Request Rejected',
        message: `Your revocation request for "${request.service_types.name}" has been rejected. Reason: "${dto.rejection_reason || 'No reason provided'}". Your document remains active. Reference: ${request.request_reference}`,
        type: 'ERROR',
        link: LINK_USER_SERVICES,
        entityType: 'SERVICE_REQUEST',
        entityId: id,
      });
    }

    return {
      message: 'Revocation rejected. Document restored to active.',
      status: 'COMPLETED',
    };
  }

  // =========================
  // READ REVOCATION LETTER FILE
  // =========================
  async readRevocationLetter(
    id: string,
  ): Promise<{ buffer: Buffer; fileName: string; mimeType: string }> {
    const request = await this.prisma.service_requests.findUnique({
      where: { id },
    });

    if (!request || !request.revocation_letter_path) {
      throw new NotFoundException(
        'No revocation letter has been uploaded for this request',
      );
    }

    const fullPath = join(
      REVOCATION_LETTER_UPLOAD_DIR,
      request.revocation_letter_path,
    );

    try {
      const buffer = await fs.readFile(fullPath);
      const ext = extname(request.revocation_letter_name || '')
        .toLowerCase()
        .replace('.', '');

      let mimeType = 'application/octet-stream';
      if (ext === 'pdf') mimeType = 'application/pdf';
      else if (ext === 'doc') mimeType = 'application/msword';
      else if (ext === 'docx')
        mimeType =
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

      return {
        buffer,
        fileName: request.revocation_letter_name || 'revocation-letter',
        mimeType,
      };
    } catch (err) {
      console.error('Revocation letter missing on disk:', err);
      throw new NotFoundException(
        'The revocation letter file is missing on the server',
      );
    }
  }

  // =========================
  // CHECK IF USER CAN REQUEST SERVICE
  // =========================
  async canRequestService(employeeId: string, serviceTypeId: string) {
    const serviceType = await this.prisma.service_types.findUnique({
      where: { id: serviceTypeId },
    });

    if (!serviceType || !serviceType.is_active) {
      return {
        canRequest: false,
        reason: 'Service type not found or inactive',
      };
    }

    if (serviceType.requires_previous_revocation) {
      const existingActiveDocument =
        await this.prisma.service_requests.findFirst({
          where: {
            employee_id: employeeId,
            service_type_id: serviceTypeId,
            status: { in: ACTIVE_DOCUMENT_STATUSES },
          },
        });

      if (existingActiveDocument) {
        return {
          canRequest: false,
          reason:
            'You must revoke your existing document before requesting a new one',
          existingRequestId: existingActiveDocument.id,
        };
      }
    }

    if (!serviceType.allow_multiple_active_requests) {
      const existingInProgress = await this.prisma.service_requests.findFirst({
        where: {
          employee_id: employeeId,
          service_type_id: serviceTypeId,
          status: { in: IN_PROGRESS_STATUSES },
        },
      });

      if (existingInProgress) {
        return {
          canRequest: false,
          reason:
            'You already have a pending or in-progress request for this service',
          existingRequestId: existingInProgress.id,
        };
      }
    }

    const requiresUserInput =
      getUserInputFieldsForServiceType(serviceType.code).length > 0;

    return {
      canRequest: true,
      requiresUserInput,
      serviceType: {
        id: serviceType.id,
        name: serviceType.name,
        code: serviceType.code,
        auto_generate: serviceType.auto_generate,
        requires_approval: serviceType.requires_approval,
      },
    };
  }

  // =========================
  // GET STATISTICS
  // =========================
  async getStatistics() {
    const [total, pending, completed, rejected, revoked, pendingRevocation] =
      await Promise.all([
        this.prisma.service_requests.count(),
        this.prisma.service_requests.count({
          where: { status: { in: ['PENDING', 'PENDING_HR_HEAD'] } },
        }),
        this.prisma.service_requests.count({ where: { status: 'COMPLETED' } }),
        this.prisma.service_requests.count({ where: { status: 'REJECTED' } }),
        this.prisma.service_requests.count({ where: { status: 'REVOKED' } }),
        this.prisma.service_requests.count({
          where: { status: 'PENDING_REVOCATION' },
        }),
      ]);

    return { total, pending, completed, rejected, revoked, pendingRevocation };
  }

  // =========================
  // GET DOCUMENT ARCHIVE
  // =========================
  async getArchive(filters?: {
    status?: string;
    search?: string;
    page?: number;
    pageSize?: number;
  }) {
    const page = filters?.page && filters.page > 0 ? filters.page : 1;
    const pageSize =
      filters?.pageSize && filters.pageSize > 0
        ? Math.min(filters.pageSize, 100)
        : 25;

    const where: Prisma.service_requestsWhereInput = {
      generated_file_name: { not: null },
    };

    if (filters?.status && filters.status !== 'all') {
      where.status = filters.status;
    }

    if (filters?.search && filters.search.trim() !== '') {
      const term = filters.search.trim();
      where.OR = [
        { request_reference: { contains: term, mode: 'insensitive' } },
        { document_number: { contains: term, mode: 'insensitive' } },
        { generated_file_name: { contains: term, mode: 'insensitive' } },
        {
          employees_service_requests_employee_idToemployees: {
            OR: [
              { full_name: { contains: term, mode: 'insensitive' } },
              { employee_code: { contains: term, mode: 'insensitive' } },
              { email: { contains: term, mode: 'insensitive' } },
            ],
          },
        },
        {
          service_types: {
            OR: [
              { name: { contains: term, mode: 'insensitive' } },
              { code: { contains: term, mode: 'insensitive' } },
            ],
          },
        },
      ];
    }

    const [total, items] = await Promise.all([
      this.prisma.service_requests.count({ where }),
      this.prisma.service_requests.findMany({
        where,
        include: {
          service_types: { select: { id: true, name: true, code: true } },
          document_templates: {
            select: { id: true, template_name: true, template_code: true },
          },
          employees_service_requests_employee_idToemployees: {
            select: {
              id: true,
              employee_code: true,
              full_name: true,
              email: true,
            },
          },
          employees_service_requests_approved_by_employee_idToemployees: {
            select: { id: true, full_name: true },
          },
        },
        orderBy: { generated_at: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);

    return {
      items,
      pagination: {
        page,
        pageSize,
        total,
        totalPages: Math.ceil(total / pageSize),
      },
    };
  }

  // =========================
  // READ GENERATED DOCUMENT
  // =========================
  async readGeneratedDocument(
    id: string,
  ): Promise<{ buffer: Buffer; fileName: string; mimeType: string }> {
    const request = await this.prisma.service_requests.findUnique({
      where: { id },
    });

    if (!request || !request.generated_file_path) {
      throw new NotFoundException(
        'No generated document is attached to this request',
      );
    }

    const fullPath = join(
      GENERATED_DOCS_UPLOAD_DIR,
      request.generated_file_path,
    );

    try {
      const buffer = await fs.readFile(fullPath);
      const ext = extname(request.generated_file_name || '')
        .toLowerCase()
        .replace('.', '');

      let mimeType = 'application/octet-stream';
      if (ext === 'pdf') mimeType = 'application/pdf';
      else if (ext === 'docx')
        mimeType =
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
      else if (ext === 'doc') mimeType = 'application/msword';

      return {
        buffer,
        fileName: request.generated_file_name || 'document',
        mimeType,
      };
    } catch (err) {
      console.error('Generated document missing on disk:', err);
      throw new NotFoundException(
        'The generated document file is missing on the server',
      );
    }
  }
}
