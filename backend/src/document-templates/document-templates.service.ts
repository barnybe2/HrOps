import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { promises as fs } from 'fs';
import { join } from 'path';
import { randomUUID } from 'crypto';
import PizZip from 'pizzip';
import { Prisma } from '@prisma/client';

import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { CreateDocumentTemplateDto } from './dto/create-document-template.dto';
import { UpdateDocumentTemplateDto } from './dto/update-document-template.dto';
import {
  getUserInputFieldsForServiceType,
  serviceTypeRequiresUserInput,
  getAllVariableKeys,
  UserInputField,
} from '../document-generator/template-variables.config';

const TEMPLATE_UPLOAD_DIR =
  process.env.TEMPLATE_UPLOAD_DIR || './uploads/templates';

@Injectable()
export class DocumentTemplatesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {
    this.ensureUploadDir();
  }

  private async ensureUploadDir() {
    try {
      await fs.mkdir(TEMPLATE_UPLOAD_DIR, { recursive: true });
    } catch (error) {
      console.error('Failed to create template upload directory:', error);
    }
  }

  // =========================
  // GET ALL TEMPLATES
  // =========================
  async findAll(filters?: {
    serviceTypeId?: string;
    includeInactive?: boolean;
  }) {
    return this.prisma.document_templates.findMany({
      where: {
        ...(filters?.serviceTypeId && {
          service_type_id: filters.serviceTypeId,
        }),
        ...(filters?.includeInactive ? {} : { is_active: true }),
      },
      include: {
        service_types: { select: { id: true, name: true, code: true } },
        employees: { select: { id: true, full_name: true } },
      },
      orderBy: [{ service_type_id: 'asc' }, { version_number: 'desc' }],
    });
  }

  // =========================
  // GET TEMPLATES BY SERVICE TYPE
  // =========================
  async findByServiceType(serviceTypeId: string) {
    return this.prisma.document_templates.findMany({
      where: { service_type_id: serviceTypeId, is_active: true },
      orderBy: { version_number: 'desc' },
    });
  }

  // =========================
  // GET ONE TEMPLATE
  // =========================
  async findOne(id: string) {
    const template = await this.prisma.document_templates.findUnique({
      where: { id },
      include: {
        service_types: true,
        employees: { select: { id: true, full_name: true } },
      },
    });
    if (!template) throw new NotFoundException('Document template not found');
    return template;
  }

  // =========================
  // GET USER INPUT FIELDS
  // =========================
  async getUserInputFields(
    templateId: string,
  ): Promise<{ requiresUserInput: boolean; fields: UserInputField[] }> {
    const template = await this.prisma.document_templates.findUnique({
      where: { id: templateId },
      include: { service_types: { select: { code: true } } },
    });
    if (!template) throw new NotFoundException('Document template not found');

    if (
      template.requires_user_input &&
      template.user_input_fields &&
      Array.isArray(template.user_input_fields) &&
      (template.user_input_fields as unknown[]).length > 0
    ) {
      return {
        requiresUserInput: true,
        fields: template.user_input_fields as unknown as UserInputField[],
      };
    }

    const serviceTypeCode = template.service_types.code;
    const defaultFields = getUserInputFieldsForServiceType(serviceTypeCode);
    return {
      requiresUserInput: defaultFields.length > 0,
      fields: defaultFields,
    };
  }

  // =========================
  // GET USER INPUT FIELDS BY SERVICE TYPE
  // =========================
  async getUserInputFieldsByServiceType(
    serviceTypeId: string,
  ): Promise<{ requiresUserInput: boolean; fields: UserInputField[] }> {
    const serviceType = await this.prisma.service_types.findUnique({
      where: { id: serviceTypeId },
      select: { code: true },
    });
    if (!serviceType) throw new NotFoundException('Service type not found');

    const defaultTemplate = await this.prisma.document_templates.findFirst({
      where: {
        service_type_id: serviceTypeId,
        is_active: true,
        is_default: true,
      },
    });

    if (
      defaultTemplate?.requires_user_input &&
      defaultTemplate.user_input_fields &&
      Array.isArray(defaultTemplate.user_input_fields) &&
      (defaultTemplate.user_input_fields as unknown[]).length > 0
    ) {
      return {
        requiresUserInput: true,
        fields:
          defaultTemplate.user_input_fields as unknown as UserInputField[],
      };
    }

    const defaultFields = getUserInputFieldsForServiceType(serviceType.code);
    return {
      requiresUserInput: defaultFields.length > 0,
      fields: defaultFields,
    };
  }

  // =========================
  // EXTRACT VARIABLES FROM TEMPLATE
  // =========================
  async extractVariablesFromTemplate(
    fileBuffer: Buffer,
  ): Promise<{ variables: string[]; userInputVariables: string[] }> {
    try {
      const zip = new PizZip(fileBuffer);
      const documentXml = zip.files['word/document.xml'];
      if (!documentXml) return { variables: [], userInputVariables: [] };

      const content = documentXml.asText();
      const variablePattern = /\{\{([a-zA-Z_][a-zA-Z0-9_]*)\}\}/g;
      const detectedVariables: string[] = [];
      let match;
      while ((match = variablePattern.exec(content)) !== null)
        detectedVariables.push(match[1]);

      const uniqueVariables = [...new Set(detectedVariables)];
      const knownVariables = getAllVariableKeys();
      const systemVariables = uniqueVariables.filter((v) =>
        knownVariables.includes(v),
      );
      const userInputVariables = uniqueVariables.filter(
        (v) => !knownVariables.includes(v),
      );
      return { variables: systemVariables, userInputVariables };
    } catch (error) {
      console.error('Failed to extract variables from template:', error);
      return { variables: [], userInputVariables: [] };
    }
  }

  // =========================
  // BUILD USER INPUT FIELDS FROM VARIABLES
  // =========================
  private buildUserInputFieldsFromVariables(
    variableKeys: string[],
    existingFields: UserInputField[] = [],
  ): UserInputField[] {
    return variableKeys.map((key) => {
      const existing = existingFields.find((f) => f.key === key);
      if (existing) return existing;
      const label = key
        .replace(/_/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase());
      let type: UserInputField['type'] = 'text';
      if (key.includes('date')) type = 'date';
      else if (key.includes('email')) type = 'email';
      else if (
        key.includes('phone') ||
        key.includes('number') ||
        key.includes('tel')
      )
        type = 'phone';
      else if (
        key.includes('amount') ||
        key.includes('salary') ||
        key.includes('count')
      )
        type = 'number';
      else if (
        key.includes('address') ||
        key.includes('description') ||
        key.includes('reason')
      )
        type = 'textarea';
      return {
        key,
        label,
        type,
        required: true,
        placeholder: `Enter ${label.toLowerCase()}`,
      };
    });
  }

  // =========================
  // SAVE VERSION RECORD
  // =========================
  private async saveVersionRecord(
    templateId: string,
    versionNumber: number,
    fileName: string,
    filePath: string,
    fileSize: number,
    changeNote: string | null,
    employeeId: string | undefined,
  ) {
    await this.prisma.document_template_versions.create({
      data: {
        template_id: templateId,
        version_number: versionNumber,
        template_file_name: fileName,
        template_file_path: filePath,
        file_size: fileSize ? BigInt(fileSize) : null,
        change_note: changeNote,
        uploaded_by_employee_id: employeeId || null,
      },
    });
  }

  // =========================
  // UPLOAD/CREATE TEMPLATE
  // =========================
  async create(
    dto: CreateDocumentTemplateDto,
    file: Express.Multer.File,
    actor: { userId?: string; username?: string; employeeId?: string },
  ) {
    const serviceType = await this.prisma.service_types.findUnique({
      where: { id: dto.service_type_id },
    });
    if (!serviceType) throw new NotFoundException('Service type not found');

    const existingCode = await this.prisma.document_templates.findUnique({
      where: { template_code: dto.template_code },
    });
    if (existingCode)
      throw new ConflictException('Template with this code already exists');

    if (!file) throw new BadRequestException('Template file is required');

    const allowedMimeTypes = [
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/msword',
      'application/pdf',
    ];
    if (!allowedMimeTypes.includes(file.mimetype))
      throw new BadRequestException(
        'Invalid file type. Only DOCX, DOC, and PDF files are allowed.',
      );

    let detectedUserInputKeys: string[] = [];
    if (
      file.mimetype ===
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
      file.mimetype === 'application/msword'
    ) {
      try {
        const { userInputVariables } = await this.extractVariablesFromTemplate(
          file.buffer,
        );
        detectedUserInputKeys = userInputVariables;
      } catch (err) {
        console.warn('Could not extract variables:', err);
      }
    }

    const fileExt = file.originalname.split('.').pop();
    const fileName = `${dto.template_code}_v1_${randomUUID()}.${fileExt}`;
    const filePath = join(TEMPLATE_UPLOAD_DIR, fileName);

    try {
      await fs.writeFile(filePath, file.buffer);
    } catch {
      throw new BadRequestException('Failed to save template file');
    }

    const latestTemplate = await this.prisma.document_templates.findFirst({
      where: { service_type_id: dto.service_type_id },
      orderBy: { version_number: 'desc' },
    });
    const versionNumber = (latestTemplate?.version_number || 0) + 1;

    if (dto.is_default) {
      await this.prisma.document_templates.updateMany({
        where: { service_type_id: dto.service_type_id, is_default: true },
        data: { is_default: false },
      });
    }

    const hasDetectedUserInput = detectedUserInputKeys.length > 0;
    const requiresUserInput =
      dto.requires_user_input ??
      hasDetectedUserInput ??
      serviceTypeRequiresUserInput(serviceType.code);

    let userInputFields: UserInputField[] = [];
    if (dto.user_input_fields && dto.user_input_fields.length > 0) {
      const dtoFieldKeys = dto.user_input_fields.map((f) => f.key);
      const additionalKeys = detectedUserInputKeys.filter(
        (k) => !dtoFieldKeys.includes(k),
      );
      userInputFields = [
        ...dto.user_input_fields,
        ...this.buildUserInputFieldsFromVariables(additionalKeys, []),
      ];
    } else if (hasDetectedUserInput) {
      userInputFields = this.buildUserInputFieldsFromVariables(
        detectedUserInputKeys,
        [],
      );
    } else if (requiresUserInput) {
      userInputFields = getUserInputFieldsForServiceType(serviceType.code);
    }

    const template = await this.prisma.document_templates.create({
      data: {
        service_type_id: dto.service_type_id,
        template_name: dto.template_name,
        template_code: dto.template_code.toUpperCase(),
        template_file_name: file.originalname,
        template_file_path: fileName,
        version_number: versionNumber,
        is_default: dto.is_default ?? true,
        is_active: dto.is_active ?? true,
        requires_user_input: requiresUserInput,
        user_input_fields:
          userInputFields.length > 0
            ? (JSON.parse(
                JSON.stringify(userInputFields),
              ) as Prisma.InputJsonValue)
            : [],
        created_by_employee_id: actor.employeeId,
      },
      include: {
        service_types: { select: { id: true, name: true, code: true } },
      },
    });

    // Save initial version record
    await this.saveVersionRecord(
      template.id,
      versionNumber,
      file.originalname,
      fileName,
      file.size,
      'Initial version',
      actor.employeeId,
    );

    await this.auditService.log({
      userId: actor.userId,
      username: actor.username,
      action: 'CREATE_DOCUMENT_TEMPLATE',
      entityType: 'DOCUMENT_TEMPLATE',
      entityId: template.id,
      newValues: {
        ...dto,
        file_name: file.originalname,
        version_number: versionNumber,
        requires_user_input: requiresUserInput,
        user_input_fields_count: userInputFields.length,
        detected_user_input_keys: detectedUserInputKeys,
      },
    });

    return template;
  }

  // =========================
  // UPDATE TEMPLATE
  // =========================
  async update(
    id: string,
    dto: UpdateDocumentTemplateDto,
    actor: { userId?: string; username?: string },
  ) {
    const existing = await this.prisma.document_templates.findUnique({
      where: { id },
    });
    if (!existing) throw new NotFoundException('Document template not found');

    if (dto.is_default) {
      await this.prisma.document_templates.updateMany({
        where: {
          service_type_id: existing.service_type_id,
          id: { not: id },
          is_default: true,
        },
        data: { is_default: false },
      });
    }

    const updateData: any = { ...dto };
    if (dto.user_input_fields !== undefined) {
      updateData.user_input_fields =
        dto.user_input_fields.length > 0
          ? (JSON.parse(
              JSON.stringify(dto.user_input_fields),
            ) as Prisma.InputJsonValue)
          : [];
    }

    const updated = await this.prisma.document_templates.update({
      where: { id },
      data: updateData,
    });

    await this.auditService.log({
      userId: actor.userId,
      username: actor.username,
      action: 'UPDATE_DOCUMENT_TEMPLATE',
      entityType: 'DOCUMENT_TEMPLATE',
      entityId: id,
      oldValues: existing,
      newValues: dto,
    });

    return updated;
  }

  // =========================
  // UPLOAD NEW VERSION
  // =========================
  async uploadNewVersion(
    id: string,
    file: Express.Multer.File,
    changeNote: string | undefined,
    actor: { userId?: string; username?: string; employeeId?: string },
  ) {
    const existing = await this.prisma.document_templates.findUnique({
      where: { id },
    });
    if (!existing) throw new NotFoundException('Document template not found');
    if (!file) throw new BadRequestException('Template file is required');

    let detectedUserInputKeys: string[] = [];
    if (
      file.mimetype ===
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
      file.mimetype === 'application/msword'
    ) {
      try {
        const { userInputVariables } = await this.extractVariablesFromTemplate(
          file.buffer,
        );
        detectedUserInputKeys = userInputVariables;
      } catch (err) {
        console.warn('Could not extract variables:', err);
      }
    }

    const fileExt = file.originalname.split('.').pop();
    const newVersion = existing.version_number + 1;
    const fileName = `${existing.template_code}_v${newVersion}_${randomUUID()}.${fileExt}`;
    const filePath = join(TEMPLATE_UPLOAD_DIR, fileName);

    try {
      await fs.writeFile(filePath, file.buffer);
    } catch {
      throw new BadRequestException('Failed to save template file');
    }

    const existingFields =
      existing.user_input_fields &&
      Array.isArray(existing.user_input_fields) &&
      (existing.user_input_fields as unknown[]).length > 0
        ? (existing.user_input_fields as unknown as UserInputField[])
        : [];
    const existingKeys = existingFields.map((f) => f.key);
    const newKeys = detectedUserInputKeys.filter(
      (k) => !existingKeys.includes(k),
    );
    const newFields = this.buildUserInputFieldsFromVariables(newKeys, []);
    const mergedFields = [...existingFields, ...newFields];
    const requiresUserInput =
      existing.requires_user_input || detectedUserInputKeys.length > 0;

    const updateData: any = {
      template_file_name: file.originalname,
      template_file_path: fileName,
      version_number: newVersion,
      requires_user_input: requiresUserInput,
    };
    if (mergedFields.length > 0)
      updateData.user_input_fields = JSON.parse(
        JSON.stringify(mergedFields),
      ) as Prisma.InputJsonValue;

    const updated = await this.prisma.document_templates.update({
      where: { id },
      data: updateData,
    });

    // Save version record
    await this.saveVersionRecord(
      id,
      newVersion,
      file.originalname,
      fileName,
      file.size,
      changeNote || `Version ${newVersion}`,
      actor.employeeId,
    );

    await this.auditService.log({
      userId: actor.userId,
      username: actor.username,
      action: 'UPLOAD_TEMPLATE_VERSION',
      entityType: 'DOCUMENT_TEMPLATE',
      entityId: id,
      oldValues: { version: existing.version_number },
      newValues: {
        version: newVersion,
        file_name: file.originalname,
        change_note: changeNote,
        detected_user_input_keys: detectedUserInputKeys,
        merged_fields_count: mergedFields.length,
      },
    });

    return updated;
  }

  // =========================
  // GET VERSION HISTORY
  // =========================
  async getVersionHistory(templateId: string) {
    const template = await this.prisma.document_templates.findUnique({
      where: { id: templateId },
    });
    if (!template) throw new NotFoundException('Document template not found');

    const versions = await this.prisma.document_template_versions.findMany({
      where: { template_id: templateId },
      include: {
        employees: {
          select: { id: true, full_name: true, employee_code: true },
        },
      },
      orderBy: { version_number: 'desc' },
    });

    return {
      template: {
        id: template.id,
        template_name: template.template_name,
        template_code: template.template_code,
        current_version: template.version_number,
      },
      versions: versions.map((v) => ({
        id: v.id,
        versionNumber: v.version_number,
        fileName: v.template_file_name,
        filePath: v.template_file_path,
        fileSize: v.file_size ? Number(v.file_size) : null,
        changeNote: v.change_note,
        uploadedBy: v.employees?.full_name || null,
        uploadedByCode: v.employees?.employee_code || null,
        createdAt: v.created_at,
        isCurrent: v.version_number === template.version_number,
      })),
    };
  }

  // =========================
  // DOWNLOAD SPECIFIC VERSION
  // =========================
  async downloadVersion(
    versionId: string,
  ): Promise<{ buffer: Buffer; fileName: string; mimeType: string }> {
    const version = await this.prisma.document_template_versions.findUnique({
      where: { id: versionId },
    });
    if (!version) throw new NotFoundException('Version not found');

    const filePath = join(TEMPLATE_UPLOAD_DIR, version.template_file_path);
    try {
      const buffer = await fs.readFile(filePath);
      const ext = version.template_file_name.split('.').pop()?.toLowerCase();
      let mimeType = 'application/octet-stream';
      if (ext === 'docx')
        mimeType =
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
      else if (ext === 'doc') mimeType = 'application/msword';
      else if (ext === 'pdf') mimeType = 'application/pdf';
      return { buffer, fileName: version.template_file_name, mimeType };
    } catch {
      throw new NotFoundException('Version file not found on disk');
    }
  }

  // =========================
  // ROLLBACK TO VERSION
  // =========================
  async rollbackToVersion(
    templateId: string,
    versionId: string,
    actor: { userId?: string; username?: string; employeeId?: string },
  ) {
    const template = await this.prisma.document_templates.findUnique({
      where: { id: templateId },
    });
    if (!template) throw new NotFoundException('Document template not found');

    const version = await this.prisma.document_template_versions.findUnique({
      where: { id: versionId },
    });
    if (!version || version.template_id !== templateId)
      throw new NotFoundException('Version not found for this template');

    if (version.version_number === template.version_number)
      throw new BadRequestException('This is already the current version');

    // Verify the file exists
    const filePath = join(TEMPLATE_UPLOAD_DIR, version.template_file_path);
    try {
      await fs.access(filePath);
    } catch {
      throw new NotFoundException(
        'Version file not found on disk. Cannot rollback.',
      );
    }

    const newVersion = template.version_number + 1;

    // Copy old file to a new path
    const fileExt = version.template_file_name.split('.').pop();
    const newFileName = `${template.template_code}_v${newVersion}_rollback_${randomUUID()}.${fileExt}`;
    const newFilePath = join(TEMPLATE_UPLOAD_DIR, newFileName);

    try {
      await fs.copyFile(filePath, newFilePath);
    } catch {
      throw new BadRequestException('Failed to restore version file');
    }

    // Update template to point to restored file
    const updated = await this.prisma.document_templates.update({
      where: { id: templateId },
      data: {
        template_file_name: version.template_file_name,
        template_file_path: newFileName,
        version_number: newVersion,
      },
    });

    // Save rollback as a new version record
    await this.saveVersionRecord(
      templateId,
      newVersion,
      version.template_file_name,
      newFileName,
      version.file_size ? Number(version.file_size) : 0,
      `Rolled back to v${version.version_number}`,
      actor.employeeId,
    );

    await this.auditService.log({
      userId: actor.userId,
      username: actor.username,
      action: 'ROLLBACK_TEMPLATE_VERSION',
      entityType: 'DOCUMENT_TEMPLATE',
      entityId: templateId,
      oldValues: { version: template.version_number },
      newValues: {
        version: newVersion,
        rolled_back_to: version.version_number,
        source_version_id: versionId,
      },
    });

    return updated;
  }

  // =========================
  // DELETE (SOFT)
  // =========================
  async delete(id: string, actor: { userId?: string; username?: string }) {
    const existing = await this.prisma.document_templates.findUnique({
      where: { id },
    });
    if (!existing) throw new NotFoundException('Document template not found');

    const updated = await this.prisma.document_templates.update({
      where: { id },
      data: { is_active: false },
    });

    await this.auditService.log({
      userId: actor.userId,
      username: actor.username,
      action: 'DELETE_DOCUMENT_TEMPLATE',
      entityType: 'DOCUMENT_TEMPLATE',
      entityId: id,
      oldValues: { is_active: true },
      newValues: { is_active: false },
    });

    return updated;
  }

  // =========================
  // DOWNLOAD TEMPLATE (current version)
  // =========================
  async downloadTemplate(
    id: string,
  ): Promise<{ buffer: Buffer; fileName: string; mimeType: string }> {
    const template = await this.prisma.document_templates.findUnique({
      where: { id },
    });
    if (!template || !template.is_active)
      throw new NotFoundException('Document template not found');

    const filePath = join(TEMPLATE_UPLOAD_DIR, template.template_file_path);
    try {
      const buffer = await fs.readFile(filePath);
      const ext = template.template_file_name.split('.').pop()?.toLowerCase();
      let mimeType = 'application/octet-stream';
      if (ext === 'docx')
        mimeType =
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
      else if (ext === 'doc') mimeType = 'application/msword';
      else if (ext === 'pdf') mimeType = 'application/pdf';
      return { buffer, fileName: template.template_file_name, mimeType };
    } catch {
      throw new NotFoundException('Template file not found on disk');
    }
  }
}
