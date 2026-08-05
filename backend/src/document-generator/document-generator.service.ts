import {
  Injectable,
  NotFoundException,
  BadRequestException,
  InternalServerErrorException,
} from '@nestjs/common';
import { promises as fs } from 'fs';
import { join } from 'path';
import { randomUUID } from 'crypto';
import * as os from 'os';
import * as path from 'path';
import PizZip from 'pizzip';
import Docxtemplater from 'docxtemplater';

import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { TemplateValidatorService } from './security/template-validator.service';
import { DocumentSigningService } from './security/document-signing.service';
import {
  getVariablesForServiceType,
  TemplateVariable,
} from './template-variables.config';

const libre = require('libreoffice-convert');
const libreConvert = require('util').promisify(libre.convert);

const GENERATED_DOCS_DIR =
  process.env.GENERATED_DOCS_DIR || './uploads/generated';
const TEMPLATES_DIR = process.env.TEMPLATE_UPLOAD_DIR || './uploads/templates';

export interface UserInputField {
  key: string;
  label: string;
  type: 'text' | 'number' | 'date' | 'email' | 'select' | 'textarea';
  required: boolean;
  placeholder?: string;
  description?: string;
  defaultValue?: string | number;
  options?: Array<{ value: string; label: string }>;
  validation?: {
    min?: number;
    max?: number;
    minLength?: number;
    maxLength?: number;
    pattern?: string;
  };
}

export interface TemplateAnalysisResult {
  allVariables: string[];
  knownVariables: string[];
  unknownVariables: string[];
  suggestedUserInputFields: UserInputField[];
}

@Injectable()
export class DocumentGeneratorService {
  private conversionQueue: Promise<void> = Promise.resolve();

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
    private readonly templateValidator: TemplateValidatorService,
    private readonly documentSigning: DocumentSigningService,
  ) {
    this.ensureDirectories();
  }

  private async ensureDirectories() {
    try {
      await fs.mkdir(GENERATED_DOCS_DIR, { recursive: true });
    } catch (error) {
      console.error('Failed to create generated docs directory:', error);
    }
  }

  // =========================
  // ANALYZE TEMPLATE FOR VARIABLES
  // =========================
  async analyzeTemplate(
    templateBuffer: Buffer,
    serviceTypeCode?: string,
  ): Promise<TemplateAnalysisResult> {
    const allVariables = this.detectTemplateVariables(templateBuffer);

    const knownVariableKeys = new Set([
      // Employee basic
      'employee_name',
      'employee_first_name',
      'employee_middle_name',
      'employee_last_name',
      'employee_code',
      'manual_employee_code',
      'employee_email',
      'employee_phone',
      'employee_national_id',
      'employee_gender',
      'employee_birth_date',
      'employee_address',
      'employee_hire_date',
      'employee_hire_type',
      'employee_probation_end',
      'employee_termination_date',
      'employee_resignation_date',
      'employee_photo_url',
      'tin_number',
      'pension_number',
      'emergency_contact_name',
      'emergency_contact_phone',
      'is_active',
      'employee_age',
      // Gender pronouns
      'gender_adjective',
      'gender_adjective_lower',
      'gender_possessive',
      'gender_possessive_lower',
      'gender_object',
      'gender_object_lower',
      // Position
      'employee_position',
      'employee_position_code',
      'employee_grade_level',
      'is_managerial',
      'is_executive',
      'position_hierarchy_rank',
      // Department
      'employee_department',
      'employee_department_code',
      'employee_department_description',
      'org_hierarchy_level',
      // Status
      'employee_status',
      'employee_status_code',
      // Supervisor
      'supervisor_name',
      'supervisor_position',
      'supervisor_email',
      'supervisor_phone',
      // Company
      'company_name',
      'company_address',
      'company_phone',
      'company_email',
      'company_website',
      'company_tin',
      'company_registration_number',
      'hr_manager_name',
      'hr_manager_title',
      'ceo_name',
      'ceo_title',
      // Document
      'document_number',
      'reference_number',
      'document_date',
      'approval_date',
      'valid_from',
      'valid_to',
      'request_reference',
      'purpose',
      'document_fingerprint',
      // Dates
      'current_date',
      'current_date_formatted',
      'current_date_long',
      'current_year',
      'current_month',
      'current_day',
      // Service duration
      'years_of_service',
      'months_of_service',
      'days_of_service',
      'service_duration',
      'total_service_duration',
      // Employment
      'last_working_day',
      'employment_status_text',
      'employment_type',
      // Compensation
      'basic_salary',
      'salary_currency',
      'salary_effective_from',
      'salary_effective_to',
      'salary_change_reason',
      'salary_in_words',
      'annual_salary',
      'annual_salary_in_words',
      'salary_month',
      'salary_year',
      'new_salary',
      'old_salary',
      'previous_salary',
      'salary_increment',
      'salary_increment_percentage',
      // Position history single
      'previous_position',
      'previous_position_start_date',
      'previous_position_end_date',
      'previous_department',
      'old_position',
      'old_grade',
      'total_promotions',
      'promotion_date',
      'positions_held_count',
      'position_history_summary',
      'position_history_formatted',
      'departments_worked_summary',
      'first_position_title',
      'first_position_start_date',
      'latest_position_title',
      // Document meta
      'promotion_effective_date',
      'id_card_issue_date',
      'id_card_expiry_date',
      'position_history_list',
      'compensation_history_list',
    ]);

    const loopItemPrefixes = ['ph_', 'comp_'];
    const knownVariables: string[] = [];
    const unknownVariables: string[] = [];

    for (const variable of allVariables) {
      const isKnown =
        knownVariableKeys.has(variable) ||
        loopItemPrefixes.some((prefix) => variable.startsWith(prefix));
      if (isKnown) {
        knownVariables.push(variable);
      } else {
        unknownVariables.push(variable);
      }
    }

    const suggestedUserInputFields: UserInputField[] = unknownVariables.map(
      (key) => {
        let type: UserInputField['type'] = 'text';
        let placeholder = '';

        if (
          key.includes('date') ||
          key.includes('_at') ||
          key.endsWith('_on')
        ) {
          type = 'date';
          placeholder = 'Select a date';
        } else if (
          key.includes('amount') ||
          key.includes('salary') ||
          key.includes('price') ||
          key.includes('loan') ||
          key.includes('guarantee')
        ) {
          type = 'number';
          placeholder = 'Enter amount';
        } else if (key.includes('email')) {
          type = 'email';
          placeholder = 'Enter email address';
        } else if (
          key.includes('description') ||
          key.includes('reason') ||
          key.includes('remarks') ||
          key.includes('address')
        ) {
          type = 'textarea';
          placeholder = 'Enter details...';
        } else {
          placeholder = `Enter ${this.formatKeyAsLabel(key).toLowerCase()}`;
        }

        return {
          key,
          label: this.formatKeyAsLabel(key),
          type,
          required: true,
          placeholder,
        };
      },
    );

    return {
      allVariables,
      knownVariables,
      unknownVariables,
      suggestedUserInputFields,
    };
  }

  private formatKeyAsLabel(key: string): string {
    return key
      .split('_')
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join(' ');
  }

  // =========================
  // GENERATE DOCUMENT FROM REQUEST
  // =========================
  async generateDocument(
    serviceRequestId: string,
    actor: { userId?: string; username?: string; employeeId?: string },
  ): Promise<{ filePath: string; fileName: string; fingerprint: string }> {
    const request = await this.prisma.service_requests.findUnique({
      where: { id: serviceRequestId },
      include: {
        service_types: true,
        document_templates: true,
        employees_service_requests_employee_idToemployees: {
          include: {
            positions: true,
            organization_nodes: {
              include: {
                organization_node_types: true,
                organization_nodes: true,
              },
            },
            employee_statuses: true,
            employees: {
              select: {
                id: true,
                full_name: true,
                first_name: true,
                last_name: true,
                email: true,
                phone_number: true,
                employee_code: true,
                positions: {
                  select: { title: true, code: true, grade_level: true },
                },
              },
            },
          },
        },
      },
    });

    if (!request) {
      throw new NotFoundException('Service request not found');
    }

    if (request.status !== 'APPROVED' && request.status !== 'COMPLETED') {
      throw new BadRequestException(
        'Request must be approved before generating document',
      );
    }

    const template = request.document_templates;
    if (!template) {
      throw new BadRequestException(
        'No template assigned to this request. Please assign a template first.',
      );
    }

    const templatePath = join(TEMPLATES_DIR, template.template_file_path);
    try {
      await fs.access(templatePath);
    } catch {
      throw new NotFoundException('Template file not found on disk');
    }

    const templateBuffer = await fs.readFile(templatePath);

    const validation = await this.templateValidator.validateTemplate(
      templateBuffer,
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      template.template_file_name,
    );

    if (!validation.isValid) {
      throw new BadRequestException(
        `Template validation failed: ${validation.errors.join(', ')}`,
      );
    }

    const usedVariableKeys = this.detectTemplateVariables(templateBuffer);
    const employee = request.employees_service_requests_employee_idToemployees;
    const userProvidedData =
      (request.user_provided_data as Record<string, any>) || {};

    const additionalData = await this.loadAdditionalDataForVariables(
      usedVariableKeys,
      employee.id,
      request,
    );

    const dataContext = await this.buildDataContext(
      employee,
      request,
      userProvidedData,
      additionalData,
    );

    const processedBuffer = this.fixSplitPlaceholders(templateBuffer);
    const filledDocBuffer = await this.fillTemplate(
      processedBuffer,
      dataContext,
    );
    this.verifyParagraphIntegrity(templateBuffer, filledDocBuffer);
    const pdfBuffer = await this.convertToPdfQueued(filledDocBuffer);

    if (!pdfBuffer || pdfBuffer.length === 0) {
      throw new InternalServerErrorException(
        'PDF conversion produced an empty file. Check LibreOffice installation.',
      );
    }

    const signingResult = await this.documentSigning.signDocument(pdfBuffer, {
      documentNumber:
        request.document_number ||
        request.request_reference ||
        `DOC-${randomUUID().slice(0, 8)}`,
      employeeId: employee.id,
      generatedAt: new Date().toISOString(),
      generatedBy: actor.employeeId || actor.userId || 'SYSTEM',
      requestId: serviceRequestId,
    });

    const fileId = randomUUID();
    const now = new Date();
    const fileName = `${request.service_types.code}_${request.request_reference || fileId}_${fileId}.pdf`;
    const yearMonth = `${now.getFullYear()}/${String(now.getMonth() + 1).padStart(2, '0')}`;
    const relativePath = `${yearMonth}/${fileName}`;
    const fullPath = join(GENERATED_DOCS_DIR, relativePath);

    await fs.mkdir(join(GENERATED_DOCS_DIR, yearMonth), { recursive: true });
    await fs.writeFile(fullPath, pdfBuffer);

    await this.prisma.service_requests.update({
      where: { id: serviceRequestId },
      data: {
        generated_file_name: fileName,
        generated_file_path: relativePath,
        generated_at: now,
        status: 'COMPLETED',
        completed_at: now,
      },
    });

    await this.auditService.log({
      userId: actor.userId,
      username: actor.username,
      action: 'GENERATE_DOCUMENT',
      entityType: 'SERVICE_REQUEST',
      entityId: serviceRequestId,
      newValues: {
        generated_file: fileName,
        integrity_hash: signingResult.integrityHash,
        signature_hash: signingResult.signatureHash,
        fingerprint: signingResult.fingerprint,
        template_used: template.template_code,
        template_version: template.version_number,
        detected_variables: usedVariableKeys,
        has_user_provided_data: Object.keys(userProvidedData).length > 0,
        user_provided_fields: Object.keys(userProvidedData),
      },
    });

    return {
      filePath: relativePath,
      fileName,
      fingerprint: signingResult.fingerprint,
    };
  }

  // =========================
  // VERIFY PARAGRAPH INTEGRITY
  // =========================
  private verifyParagraphIntegrity(
    originalBuffer: Buffer,
    processedBuffer: Buffer,
  ): void {
    try {
      const originalZip = new PizZip(originalBuffer);
      const processedZip = new PizZip(processedBuffer);
      const docXml = 'word/document.xml';

      if (originalZip.files[docXml] && processedZip.files[docXml]) {
        const originalContent = originalZip.files[docXml].asText();
        const processedContent = processedZip.files[docXml].asText();
        const originalParagraphs = (originalContent.match(/<w:p[\s>]/g) || [])
          .length;
        const processedParagraphs = (processedContent.match(/<w:p[\s>]/g) || [])
          .length;

        console.log(
          `[DocumentGenerator] Paragraph integrity check: original=${originalParagraphs}, processed=${processedParagraphs}`,
        );

        if (processedParagraphs < originalParagraphs) {
          console.error(
            `[DocumentGenerator] WARNING: Lost ${originalParagraphs - processedParagraphs} paragraphs during processing!`,
          );
        }
      }
    } catch (error) {
      console.warn(
        '[DocumentGenerator] Paragraph integrity check failed:',
        error,
      );
    }
  }

  private convertToPdfQueued(docxBuffer: Buffer): Promise<Buffer> {
    const result = this.conversionQueue.then(() =>
      this.convertToPdf(docxBuffer),
    );
    this.conversionQueue = result.then(
      () => {},
      () => {},
    );
    return result;
  }

  private async convertToPdf(docxBuffer: Buffer): Promise<Buffer> {
    const tmpDocxPath = path.join(os.tmpdir(), `${randomUUID()}.docx`);

    try {
      await fs.writeFile(tmpDocxPath, docxBuffer);
      console.log(
        `[DocumentGenerator] Written temp DOCX: ${tmpDocxPath}, size: ${docxBuffer.length} bytes`,
      );

      const diskBuffer = await fs.readFile(tmpDocxPath);
      console.log(`[DocumentGenerator] Starting LibreOffice conversion...`);

      const pdfBuffer: Buffer = await libreConvert(
        diskBuffer,
        '.pdf',
        undefined,
      );

      if (!pdfBuffer || pdfBuffer.length === 0) {
        throw new Error('LibreOffice returned an empty PDF buffer');
      }

      console.log(
        `[DocumentGenerator] Conversion complete, PDF size: ${pdfBuffer.length} bytes`,
      );
      return pdfBuffer;
    } catch (error: any) {
      console.error('[DocumentGenerator] PDF conversion error:', error);
      throw new InternalServerErrorException(
        `Failed to convert document to PDF: ${error.message}`,
      );
    } finally {
      try {
        await fs.unlink(tmpDocxPath);
      } catch {}
    }
  }

  // ================================================================
  // FIX SPLIT PLACEHOLDERS
  // ================================================================
  private fixSplitPlaceholders(templateBuffer: Buffer): Buffer {
    try {
      const zip = new PizZip(templateBuffer);
      const xmlFiles = [
        'word/document.xml',
        'word/header1.xml',
        'word/header2.xml',
        'word/header3.xml',
        'word/footer1.xml',
        'word/footer2.xml',
        'word/footer3.xml',
      ];

      let modified = false;

      for (const xmlFile of xmlFiles) {
        if (!zip.files[xmlFile]) continue;
        const original = zip.files[xmlFile].asText();
        if (!this.hasSplitPlaceholders(original)) continue;
        const fixed = this.reassembleSplitRuns(original);

        if (fixed !== original) {
          const origPCount = (original.match(/<\/w:p>/g) || []).length;
          const fixedPCount = (fixed.match(/<\/w:p>/g) || []).length;

          if (fixedPCount < origPCount) {
            console.error(
              `[fixSplitPlaceholders] ABORTED for ${xmlFile}: would lose paragraphs (${origPCount} → ${fixedPCount})`,
            );
            continue;
          }

          zip.file(xmlFile, fixed);
          modified = true;
          console.log(`[fixSplitPlaceholders] Fixed split runs in: ${xmlFile}`);
        }
      }

      if (!modified) return templateBuffer;

      return zip.generate({
        type: 'nodebuffer',
        compression: 'DEFLATE',
        compressionOptions: { level: 6 },
      });
    } catch (error) {
      console.warn(
        '[fixSplitPlaceholders] Failed, using original template:',
        error,
      );
      return templateBuffer;
    }
  }

  private hasSplitPlaceholders(xml: string): boolean {
    const textRegex = /<w:t[^>]*>([^<]*)<\/w:t>/g;
    let prevText = '';
    let match: RegExpExecArray | null;

    while ((match = textRegex.exec(xml)) !== null) {
      const combined = prevText + match[1];
      if (
        (prevText.includes('{{') && !prevText.includes('}}')) ||
        (combined.includes('{{') &&
          combined.includes('}}') &&
          !match[1].includes('{{'))
      ) {
        return true;
      }
      prevText = match[1];
    }
    return false;
  }

  private reassembleSplitRuns(xml: string): string {
    const output: string[] = [];
    let cursor = 0;

    while (cursor < xml.length) {
      const pStart = xml.indexOf('<w:p', cursor);
      if (pStart === -1) {
        output.push(xml.slice(cursor));
        break;
      }
      output.push(xml.slice(cursor, pStart));
      const pEnd = this.findMatchingClose(xml, pStart, 'w:p');
      if (pEnd === -1) {
        output.push(xml.slice(pStart));
        break;
      }

      const closingTagEnd = pEnd + '</w:p>'.length;
      const paragraphXml = xml.slice(pStart, closingTagEnd);

      if (this.paragraphMightHaveSplitPlaceholder(paragraphXml)) {
        output.push(this.fixRunsInParagraph(paragraphXml));
      } else {
        output.push(paragraphXml);
      }
      cursor = closingTagEnd;
    }
    return output.join('');
  }

  private findMatchingClose(
    xml: string,
    openStart: number,
    tagName: string,
  ): number {
    const openTag = `<${tagName}`;
    const closeTag = `</${tagName}>`;
    const openEnd = xml.indexOf('>', openStart);
    if (openEnd === -1) return -1;
    if (xml[openEnd - 1] === '/') return -1;

    let depth = 1;
    let pos = openEnd + 1;

    while (pos < xml.length && depth > 0) {
      const nextOpen = xml.indexOf(openTag, pos);
      const nextClose = xml.indexOf(closeTag, pos);
      if (nextClose === -1) return -1;

      if (nextOpen !== -1 && nextOpen < nextClose) {
        const charAfterTag = xml[nextOpen + openTag.length];
        if (
          charAfterTag === ' ' ||
          charAfterTag === '>' ||
          charAfterTag === '/'
        ) {
          const tagEnd = xml.indexOf('>', nextOpen);
          if (tagEnd !== -1 && xml[tagEnd - 1] !== '/') {
            depth++;
          }
        }
        pos = nextOpen + openTag.length;
      } else {
        depth--;
        if (depth === 0) return nextClose;
        pos = nextClose + closeTag.length;
      }
    }
    return -1;
  }

  private paragraphMightHaveSplitPlaceholder(pXml: string): boolean {
    const texts: string[] = [];
    const tRegex = /<w:t[^>]*>([^<]*)<\/w:t>/g;
    let m: RegExpExecArray | null;
    while ((m = tRegex.exec(pXml)) !== null) {
      texts.push(m[1]);
    }

    if (texts.length <= 1) return false;
    const combined = texts.join('');
    if (!combined.includes('{{') || !combined.includes('}}')) return false;

    const charToRun: number[] = [];
    for (let i = 0; i < texts.length; i++) {
      for (let j = 0; j < texts[i].length; j++) {
        charToRun.push(i);
      }
    }

    let searchPos = 0;
    while (searchPos < combined.length) {
      const openIdx = combined.indexOf('{{', searchPos);
      if (openIdx === -1) break;
      const closeIdx = combined.indexOf('}}', openIdx + 2);
      if (closeIdx === -1) break;
      const startRun = charToRun[openIdx];
      const endRun = charToRun[closeIdx + 1];
      if (startRun !== endRun) return true;
      searchPos = closeIdx + 2;
    }
    return false;
  }

  private fixRunsInParagraph(pXml: string): string {
    const runRegex = /<w:r\b[^>]*>[\s\S]*?<\/w:r>/g;
    const runs: Array<{
      fullMatch: string;
      start: number;
      end: number;
      text: string;
      rPr: string;
      tTagAttrs: string;
    }> = [];

    let m: RegExpExecArray | null;
    while ((m = runRegex.exec(pXml)) !== null) {
      const fullMatch = m[0];
      const start = m.index;
      const end = start + fullMatch.length;
      const rPrMatch = fullMatch.match(/<w:rPr>[\s\S]*?<\/w:rPr>/);
      const rPr = rPrMatch ? rPrMatch[0] : '';
      const tMatch = fullMatch.match(/<w:t([^>]*)>([^<]*)<\/w:t>/);
      const tTagAttrs = tMatch ? tMatch[1] : '';
      const text = tMatch ? tMatch[2] : '';
      runs.push({ fullMatch, start, end, text, rPr, tTagAttrs });
    }

    if (runs.length <= 1) return pXml;

    const texts = runs.map((r) => r.text);
    const groups = this.findMergeGroups(texts);
    if (groups.length === 0) return pXml;

    let result = pXml;

    for (let g = groups.length - 1; g >= 0; g--) {
      const group = groups[g];
      let mergedText = '';
      for (let i = group.start; i <= group.end; i++) {
        mergedText += runs[i].text;
      }

      const firstRun = runs[group.start];
      const needsPreserve =
        mergedText.startsWith(' ') ||
        mergedText.endsWith(' ') ||
        mergedText.includes('  ');
      let tAttrs = firstRun.tTagAttrs;
      if (needsPreserve && !tAttrs.includes('xml:space')) {
        tAttrs = ' xml:space="preserve"';
      }

      const mergedRunXml =
        '<w:r>' +
        firstRun.rPr +
        '<w:t' +
        tAttrs +
        '>' +
        this.escapeXmlOutsidePlaceholders(mergedText) +
        '</w:t>' +
        '</w:r>';

      const replaceStart = runs[group.start].start;
      const replaceEnd = runs[group.end].end;
      result =
        result.slice(0, replaceStart) + mergedRunXml + result.slice(replaceEnd);
    }
    return result;
  }

  private findMergeGroups(
    texts: string[],
  ): Array<{ start: number; end: number }> {
    const combined = texts.join('');
    if (!combined.includes('{{') || !combined.includes('}}')) return [];

    const charToRun: number[] = [];
    for (let i = 0; i < texts.length; i++) {
      for (let j = 0; j < texts[i].length; j++) {
        charToRun.push(i);
      }
    }

    const groups: Array<{ start: number; end: number }> = [];
    let searchPos = 0;

    while (searchPos < combined.length) {
      const openIdx = combined.indexOf('{{', searchPos);
      if (openIdx === -1) break;
      const closeIdx = combined.indexOf('}}', openIdx + 2);
      if (closeIdx === -1) break;
      const lastCharIdx = closeIdx + 1;
      const startRun = charToRun[openIdx];
      const endRun = charToRun[lastCharIdx];
      if (
        startRun !== undefined &&
        endRun !== undefined &&
        startRun !== endRun
      ) {
        groups.push({ start: startRun, end: endRun });
      }
      searchPos = closeIdx + 2;
    }

    if (groups.length === 0) return [];

    const sorted = [...groups].sort((a, b) => a.start - b.start);
    const merged: Array<{ start: number; end: number }> = [sorted[0]];

    for (let i = 1; i < sorted.length; i++) {
      const last = merged[merged.length - 1];
      if (sorted[i].start <= last.end + 1) {
        last.end = Math.max(last.end, sorted[i].end);
      } else {
        merged.push(sorted[i]);
      }
    }
    return merged;
  }

  private escapeXmlOutsidePlaceholders(text: string): string {
    const parts = text.split(/({{[\s\S]*?}})/g);
    return parts
      .map((part, index) => {
        if (index % 2 === 1) return part;
        return part
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;')
          .replace(/'/g, '&apos;');
      })
      .join('');
  }

  private detectTemplateVariables(templateBuffer: Buffer): string[] {
    try {
      const zip = new PizZip(templateBuffer);
      const xmlFiles = [
        'word/document.xml',
        'word/header1.xml',
        'word/header2.xml',
        'word/header3.xml',
        'word/footer1.xml',
        'word/footer2.xml',
        'word/footer3.xml',
      ];

      const allKeys = new Set<string>();

      for (const xmlFile of xmlFiles) {
        if (zip.files[xmlFile]) {
          const content = zip.files[xmlFile].asText();
          const textParts: string[] = [];
          const textRegex = /<w:t[^>]*>([^<]*)<\/w:t>/g;
          let match;
          while ((match = textRegex.exec(content)) !== null) {
            textParts.push(match[1]);
          }

          const fullText = textParts.join('');
          const pattern = /\{\{[#/]?([a-zA-Z_][a-zA-Z0-9_]*)\}\}/g;
          let varMatch;
          while ((varMatch = pattern.exec(fullText)) !== null) {
            allKeys.add(varMatch[1]);
          }
        }
      }

      console.log(
        `[DocumentGenerator] Detected ${allKeys.size} template variables:`,
        [...allKeys],
      );
      return [...allKeys];
    } catch (error) {
      console.warn('Could not detect template variables:', error);
      return [];
    }
  }

  // =========================
  // LOAD ADDITIONAL DATA FOR VARIABLES
  // =========================
  private async loadAdditionalDataForVariables(
    variableKeys: string[],
    employeeId: string,
    request: any,
  ): Promise<{
    compensation?: any;
    positionHistory?: any[];
    compensationHistory?: any[];
  }> {
    const result: {
      compensation?: any;
      positionHistory?: any[];
      compensationHistory?: any[];
    } = {};

    const needsCompensation = variableKeys.some(
      (k) =>
        [
          'basic_salary',
          'salary_currency',
          'salary_effective_from',
          'salary_effective_to',
          'salary_in_words',
          'salary_change_reason',
          'annual_salary',
          'annual_salary_in_words',
          'new_salary',
          'old_salary',
          'salary_increment',
          'salary_increment_percentage',
          'salary_month',
          'salary_year',
        ].includes(k) || k.startsWith('comp_'),
    );

    if (needsCompensation) {
      result.compensation = await this.prisma.employee_compensation.findFirst({
        where: { employee_id: employeeId, is_active: true },
        orderBy: { effective_from: 'desc' },
      });
    }

    const needsPositionHistory = variableKeys.some(
      (k) =>
        [
          'previous_position',
          'previous_position_start_date',
          'previous_position_end_date',
          'previous_department',
          'promotion_date',
          'total_promotions',
          'position_history_summary',
          'position_history_formatted',
          'positions_held_count',
          'departments_worked_summary',
          'old_position',
          'old_grade',
          'last_working_day',
          'employment_status_text',
          'years_of_service',
          'months_of_service',
          'service_duration',
          'total_service_duration',
          'first_position_title',
          'first_position_start_date',
          'latest_position_title',
        ].includes(k) || k.startsWith('ph_'),
    );

    if (needsPositionHistory) {
      result.positionHistory =
        await this.prisma.employee_position_history.findMany({
          where: { employee_id: employeeId },
          include: {
            positions: {
              select: {
                title: true,
                code: true,
                grade_level: true,
                is_managerial: true,
                is_executive: true,
                hierarchy_rank: true,
              },
            },
            organization_nodes: {
              select: {
                name: true,
                code: true,
                description: true,
                organization_node_types: { select: { name: true, code: true } },
              },
            },
          },
          orderBy: { start_date: 'asc' },
        });
    }

    const needsCompensationHistory = variableKeys.some((k) =>
      k.startsWith('comp_'),
    );

    if (needsCompensationHistory) {
      result.compensationHistory =
        await this.prisma.employee_compensation.findMany({
          where: { employee_id: employeeId },
          orderBy: { effective_from: 'desc' },
        });
    }

    return result;
  }

  // =========================
  // BUILD DATA CONTEXT
  // =========================
  private async buildDataContext(
    employee: any,
    request: any,
    userProvidedData: Record<string, any>,
    additionalData: {
      compensation?: any;
      positionHistory?: any[];
      compensationHistory?: any[];
    },
  ): Promise<Record<string, any>> {
    const context: Record<string, any> = {};

    // ── Employee basic info
    context['employee_name'] = this.sanitize(
      employee?.full_name ||
        [employee?.first_name, employee?.middle_name, employee?.last_name]
          .filter(Boolean)
          .join(' '),
    );
    context['employee_first_name'] = this.sanitize(employee?.first_name);
    context['employee_middle_name'] = this.sanitize(employee?.middle_name);
    context['employee_last_name'] = this.sanitize(employee?.last_name);
    context['employee_code'] = this.sanitize(employee?.employee_code);
    context['manual_employee_code'] = this.sanitize(
      employee?.manual_employee_code,
    );
    context['employee_email'] = this.sanitize(employee?.email);
    context['employee_phone'] = this.sanitize(employee?.phone_number);
    context['employee_national_id'] = this.sanitize(employee?.national_id);
    context['employee_gender'] = this.sanitize(employee?.gender);

    // ── Gender pronouns
    const genderRaw = (employee?.gender || '').toLowerCase().trim();
    const isMale = genderRaw === 'male' || genderRaw === 'm';
    const isFemale = genderRaw === 'female' || genderRaw === 'f';

    context['gender_adjective'] = isMale ? 'He' : isFemale ? 'She' : 'He/She';
    context['gender_adjective_lower'] = isMale
      ? 'he'
      : isFemale
        ? 'she'
        : 'he/she';
    context['gender_possessive'] = isMale
      ? 'His'
      : isFemale
        ? 'Her'
        : 'His/Her';
    context['gender_possessive_lower'] = isMale
      ? 'his'
      : isFemale
        ? 'her'
        : 'his/her';
    context['gender_object'] = isMale ? 'Him' : isFemale ? 'Her' : 'Him/Her';
    context['gender_object_lower'] = isMale
      ? 'him'
      : isFemale
        ? 'her'
        : 'him/her';

    // ── Dates & personal
    context['employee_birth_date'] = this.formatDate(employee?.birth_date);
    context['employee_address'] = this.sanitize(employee?.address);
    context['employee_hire_date'] = this.formatDate(employee?.hire_date);
    context['employee_hire_type'] = this.sanitize(employee?.hire_type);
    context['employee_probation_end'] = this.formatDate(
      employee?.probation_end_date,
    );
    context['employee_termination_date'] = this.formatDate(
      employee?.termination_date,
    );
    context['employee_resignation_date'] = this.formatDate(
      employee?.resignation_date,
    );
    context['employee_photo_url'] = this.sanitize(employee?.profile_image_url);
    context['tin_number'] = this.sanitize(employee?.tin_number);
    context['pension_number'] = this.sanitize(employee?.pension_number);
    context['emergency_contact_name'] = this.sanitize(
      employee?.emergency_contact_name,
    );
    context['emergency_contact_phone'] = this.sanitize(
      employee?.emergency_contact_phone,
    );
    context['is_active'] = employee?.is_active ? 'Active' : 'Inactive';

    // ── Age
    if (employee?.birth_date) {
      const birthDate = new Date(employee.birth_date);
      const ageDiff = Date.now() - birthDate.getTime();
      const ageDate = new Date(ageDiff);
      context['employee_age'] = Math.abs(
        ageDate.getUTCFullYear() - 1970,
      ).toString();
    } else {
      context['employee_age'] = '';
    }

    // ── Current position
    context['employee_position'] = this.sanitize(employee?.positions?.title);
    context['employee_position_code'] = this.sanitize(
      employee?.positions?.code,
    );
    context['employee_grade_level'] = this.sanitize(
      employee?.positions?.grade_level,
    );
    context['is_managerial'] = employee?.positions?.is_managerial
      ? 'Yes'
      : 'No';
    context['is_executive'] = employee?.positions?.is_executive ? 'Yes' : 'No';
    context['position_hierarchy_rank'] =
      employee?.positions?.hierarchy_rank?.toString() || '';

    // ── Department
    context['employee_department'] = this.sanitize(
      employee?.organization_nodes?.name,
    );
    context['employee_department_code'] = this.sanitize(
      employee?.organization_nodes?.code,
    );
    context['employee_department_description'] = this.sanitize(
      employee?.organization_nodes?.description,
    );
    context['org_hierarchy_level'] =
      employee?.organization_nodes?.hierarchy_level?.toString() || '';

    // ── Status
    context['employee_status'] = this.sanitize(
      employee?.employee_statuses?.name,
    );
    context['employee_status_code'] = this.sanitize(
      employee?.employee_statuses?.code,
    );

    // ── Supervisor
    context['supervisor_name'] = this.sanitize(employee?.employees?.full_name);
    context['supervisor_position'] = this.sanitize(
      employee?.employees?.positions?.title,
    );
    context['supervisor_email'] = this.sanitize(employee?.employees?.email);
    context['supervisor_phone'] = this.sanitize(
      employee?.employees?.phone_number,
    );

    // ── Company
    context['company_name'] = this.sanitize(
      process.env.COMPANY_NAME || 'Organization',
    );
    context['company_address'] = this.sanitize(
      process.env.COMPANY_ADDRESS || '',
    );
    context['company_phone'] = this.sanitize(process.env.COMPANY_PHONE || '');
    context['company_email'] = this.sanitize(process.env.COMPANY_EMAIL || '');
    context['company_website'] = this.sanitize(
      process.env.COMPANY_WEBSITE || '',
    );
    context['company_tin'] = this.sanitize(process.env.COMPANY_TIN || '');
    context['company_registration_number'] = this.sanitize(
      process.env.COMPANY_REGISTRATION_NUMBER || '',
    );
    context['hr_manager_name'] = this.sanitize(
      process.env.HR_MANAGER_NAME || '',
    );
    context['hr_manager_title'] = this.sanitize(
      process.env.HR_MANAGER_TITLE || 'HR Manager',
    );
    context['ceo_name'] = this.sanitize(process.env.CEO_NAME || '');
    context['ceo_title'] = this.sanitize(
      process.env.CEO_TITLE || 'Chief Executive Officer',
    );

    // ── Document metadata
    context['document_number'] = this.sanitize(request?.document_number || '');
    context['reference_number'] = this.sanitize(
      request?.document_number || request?.request_reference || '',
    );
    context['document_date'] = this.formatDate(
      request?.approved_at || new Date(),
    );
    context['approval_date'] = this.formatDate(request?.approved_at);
    context['valid_from'] = this.formatDate(request?.valid_from);
    context['valid_to'] = this.formatDate(request?.valid_to);
    context['request_reference'] = this.sanitize(request?.request_reference);
    context['purpose'] = this.sanitize(request?.purpose);

    // ── Current date helpers
    const now = new Date();
    context['current_date'] = this.formatDate(now);
    context['current_date_formatted'] = this.formatDateShort(now);
    context['current_date_long'] = this.formatDateLong(now);
    context['current_year'] = now.getFullYear().toString();
    context['current_month'] = now.toLocaleString('en-US', { month: 'long' });
    context['current_day'] = now.getDate().toString();

    // ── Service duration
    const hireDate = employee?.hire_date ? new Date(employee.hire_date) : null;
    if (hireDate) {
      const endDate = employee?.termination_date
        ? new Date(employee.termination_date)
        : employee?.resignation_date
          ? new Date(employee.resignation_date)
          : now;
      const diffMs = endDate.getTime() - hireDate.getTime();
      const totalDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
      const diffYears = Math.floor(diffMs / (1000 * 60 * 60 * 24 * 365.25));
      const diffMonths = Math.floor(
        (diffMs % (1000 * 60 * 60 * 24 * 365.25)) /
          (1000 * 60 * 60 * 24 * 30.44),
      );

      context['years_of_service'] = diffYears.toString();
      context['months_of_service'] = diffMonths.toString();
      context['days_of_service'] = totalDays.toString();

      const parts: string[] = [];
      if (diffYears > 0)
        parts.push(`${diffYears} year${diffYears > 1 ? 's' : ''}`);
      if (diffMonths > 0)
        parts.push(`${diffMonths} month${diffMonths > 1 ? 's' : ''}`);
      context['service_duration'] = parts.join(' and ') || 'Less than a month';
      context['total_service_duration'] = context['service_duration'];
    } else {
      context['years_of_service'] = '';
      context['months_of_service'] = '';
      context['days_of_service'] = '';
      context['service_duration'] = '';
      context['total_service_duration'] = '';
    }

    context['last_working_day'] = this.formatDate(
      employee?.termination_date || employee?.resignation_date,
    );
    context['employment_status_text'] = employee?.is_active
      ? 'is currently employed'
      : 'was employed';
    context['employment_type'] = this.sanitize(employee?.hire_type);

    // ── Compensation
    const compensation = additionalData.compensation;
    if (compensation) {
      const basicSalary = Number(compensation.basic_salary);
      context['basic_salary'] = this.formatCurrency(basicSalary);
      context['salary_currency'] = this.sanitize(
        compensation.currency || 'ETB',
      );
      context['salary_effective_from'] = this.formatDate(
        compensation.effective_from,
      );
      context['salary_effective_to'] = this.formatDate(
        compensation.effective_to,
      );
      context['salary_change_reason'] = this.sanitize(
        compensation.change_reason,
      );
      context['salary_in_words'] = this.numberToWords(basicSalary);
      context['annual_salary'] = this.formatCurrency(basicSalary * 12);
      context['annual_salary_in_words'] = this.numberToWords(basicSalary * 12);
      context['salary_month'] = now.toLocaleString('en-US', {
        month: 'long',
        year: 'numeric',
      });
      context['salary_year'] = now.getFullYear().toString();
      context['new_salary'] = context['basic_salary'];
    } else {
      context['basic_salary'] = '';
      context['salary_currency'] = 'ETB';
      context['salary_effective_from'] = '';
      context['salary_effective_to'] = '';
      context['salary_change_reason'] = '';
      context['salary_in_words'] = '';
      context['annual_salary'] = '';
      context['annual_salary_in_words'] = '';
      context['salary_month'] = '';
      context['salary_year'] = '';
      context['new_salary'] = '';
    }

    // ── Position History
    const positionHistory = additionalData.positionHistory || [];

    if (positionHistory.length > 0) {
      const firstRecord = positionHistory[0];
      const lastRecord = positionHistory[positionHistory.length - 1];

      const previousPositions = employee?.is_active
        ? positionHistory.slice(0, -1)
        : positionHistory;
      const lastPrevious = previousPositions[previousPositions.length - 1];

      context['previous_position'] = this.sanitize(
        lastPrevious?.positions?.title,
      );
      context['previous_position_start_date'] = this.formatDate(
        lastPrevious?.start_date,
      );
      context['previous_position_end_date'] = this.formatDate(
        lastPrevious?.end_date,
      );
      context['previous_department'] = this.sanitize(
        lastPrevious?.organization_nodes?.name,
      );
      context['old_position'] = context['previous_position'];
      context['old_grade'] = this.sanitize(
        lastPrevious?.positions?.grade_level,
      );

      context['first_position_title'] = this.sanitize(
        firstRecord?.positions?.title,
      );
      context['first_position_start_date'] = this.formatDate(
        firstRecord?.start_date,
      );
      context['latest_position_title'] = this.sanitize(
        lastRecord?.positions?.title,
      );

      const promotions = positionHistory.filter(
        (h) => h.change_type === 'PROMOTION',
      );
      context['total_promotions'] = promotions.length.toString();
      context['promotion_date'] = this.formatDate(
        promotions[promotions.length - 1]?.start_date,
      );
      context['positions_held_count'] = positionHistory.length.toString();

      context['position_history_summary'] = positionHistory
        .map(
          (h) =>
            `${h.positions?.title} (${this.formatDate(h.start_date)} - ${h.end_date ? this.formatDate(h.end_date) : 'Present'})`,
        )
        .join(', ');

      const deptSet = new Set(
        positionHistory.map((h) => h.organization_nodes?.name).filter(Boolean),
      );
      context['departments_worked_summary'] = [...deptSet].join(', ');

      // ── Position History Formatted (paragraph style for letters)
      context['position_history_formatted'] = (() => {
        const historyEntries = positionHistory.map((h) => {
          const title = h.positions?.title || 'Unknown Position';
          const startDate = h.start_date
            ? new Date(h.start_date).toLocaleDateString('en-US', {
                month: 'long',
                year: 'numeric',
              })
            : '';
          const endDate = h.end_date
            ? new Date(h.end_date).toLocaleDateString('en-US', {
                month: 'long',
                year: 'numeric',
              })
            : null;

          if (endDate) {
            return `${title} from ${startDate} to ${endDate}`;
          } else {
            return `${title} from ${startDate} - Present`;
          }
        });

        if (historyEntries.length > 0) {
          return historyEntries.join(', ');
        }

        const currentTitle = employee?.positions?.title;
        const hireDateStr = employee?.hire_date
          ? new Date(employee.hire_date).toLocaleDateString('en-US', {
              month: 'long',
              year: 'numeric',
            })
          : '';
        if (currentTitle && hireDateStr)
          return `${currentTitle} from ${hireDateStr} - Present`;
        if (currentTitle) return `${currentTitle} - Present`;
        return '';
      })();

      // ── Salary diff for promotion letters
      if (compensation && positionHistory.length > 1) {
        const prevComp = await this.prisma.employee_compensation.findFirst({
          where: { employee_id: employee.id, is_active: false },
          orderBy: { effective_from: 'desc' },
        });
        if (prevComp) {
          const prevSalary = Number(prevComp.basic_salary);
          const currSalary = Number(compensation.basic_salary);
          context['old_salary'] = this.formatCurrency(prevSalary);
          context['previous_salary'] = context['old_salary'];
          context['salary_increment'] = this.formatCurrency(
            currSalary - prevSalary,
          );
          context['salary_increment_percentage'] =
            prevSalary > 0
              ? `${(((currSalary - prevSalary) / prevSalary) * 100).toFixed(1)}%`
              : '0%';
        } else {
          context['old_salary'] = '';
          context['previous_salary'] = '';
          context['salary_increment'] = '';
          context['salary_increment_percentage'] = '';
        }
      } else {
        context['old_salary'] = '';
        context['previous_salary'] = '';
        context['salary_increment'] = '';
        context['salary_increment_percentage'] = '';
      }

      // ── Position history loop
      const changeTypeMap: Record<string, string> = {
        INITIAL: 'Initial Appointment',
        PROMOTION: 'Promotion',
        TRANSFER: 'Transfer',
        DEMOTION: 'Demotion',
        REASSIGNMENT: 'Reassignment',
        ACTING: 'Acting',
        SECONDMENT: 'Secondment',
        REINSTATEMENT: 'Reinstatement',
      };

      context['position_history_list'] = positionHistory.map((h, idx) => {
        const start = h.start_date ? new Date(h.start_date) : null;
        const end = h.end_date ? new Date(h.end_date) : null;
        const durationEnd = end ?? new Date();
        let durationYears = 0;
        let durationMonths = 0;

        if (start) {
          const diffMs = durationEnd.getTime() - start.getTime();
          durationYears = Math.floor(diffMs / (1000 * 60 * 60 * 24 * 365.25));
          durationMonths = Math.floor(
            (diffMs % (1000 * 60 * 60 * 24 * 365.25)) /
              (1000 * 60 * 60 * 24 * 30.44),
          );
        }

        const durationParts: string[] = [];
        if (durationYears > 0)
          durationParts.push(
            `${durationYears} yr${durationYears > 1 ? 's' : ''}`,
          );
        if (durationMonths > 0)
          durationParts.push(
            `${durationMonths} mo${durationMonths > 1 ? 's' : ''}`,
          );
        const duration = durationParts.join(' ') || '< 1 month';

        const changeTypeLabel =
          changeTypeMap[h.change_type?.toUpperCase()] ??
          this.sanitize(h.change_type);
        const isCurrent = !h.end_date && !!employee?.is_active;

        return {
          ph_index: (idx + 1).toString(),
          ph_position_title: this.sanitize(h.positions?.title),
          ph_position_code: this.sanitize(h.positions?.code),
          ph_position_grade: this.sanitize(h.positions?.grade_level),
          ph_is_managerial: h.positions?.is_managerial ? 'Yes' : 'No',
          ph_is_executive: h.positions?.is_executive ? 'Yes' : 'No',
          ph_hierarchy_rank: h.positions?.hierarchy_rank?.toString() ?? '',
          ph_department: this.sanitize(h.organization_nodes?.name),
          ph_department_code: this.sanitize(h.organization_nodes?.code),
          ph_org_type: this.sanitize(
            h.organization_nodes?.organization_node_types?.name,
          ),
          ph_start_date: this.formatDate(h.start_date),
          ph_end_date: h.end_date ? this.formatDate(h.end_date) : 'Present',
          ph_duration: duration,
          ph_duration_years: durationYears.toString(),
          ph_duration_months: durationMonths.toString(),
          ph_change_type: this.sanitize(h.change_type),
          ph_change_type_label: changeTypeLabel,
          ph_remarks: this.sanitize(h.remarks),
          ph_is_current: isCurrent ? 'Yes' : 'No',
        };
      });
    } else {
      // ── No position history
      context['previous_position'] = '';
      context['previous_position_start_date'] = '';
      context['previous_position_end_date'] = '';
      context['previous_department'] = '';
      context['old_position'] = '';
      context['old_grade'] = '';
      context['total_promotions'] = '0';
      context['promotion_date'] = '';
      context['positions_held_count'] = '0';
      context['position_history_summary'] = '';
      context['departments_worked_summary'] = '';
      context['old_salary'] = '';
      context['previous_salary'] = '';
      context['salary_increment'] = '';
      context['salary_increment_percentage'] = '';
      context['first_position_title'] = '';
      context['first_position_start_date'] = '';
      context['latest_position_title'] = '';
      context['position_history_list'] = [];

      // Fallback for position_history_formatted — use current position
      context['position_history_formatted'] = (() => {
        const currentTitle = employee?.positions?.title;
        const hireDateStr = employee?.hire_date
          ? new Date(employee.hire_date).toLocaleDateString('en-US', {
              month: 'long',
              year: 'numeric',
            })
          : '';
        if (currentTitle && hireDateStr)
          return `${currentTitle} from ${hireDateStr} - Present`;
        if (currentTitle) return `${currentTitle} - Present`;
        return '';
      })();
    }

    // ── Compensation history loop
    const compensationHistory = additionalData.compensationHistory || [];
    context['compensation_history_list'] = compensationHistory.map(
      (c, idx) => ({
        comp_index: (idx + 1).toString(),
        comp_basic_salary: this.formatCurrency(Number(c.basic_salary)),
        comp_salary_in_words: this.numberToWords(Number(c.basic_salary)),
        comp_currency: this.sanitize(c.currency || 'ETB'),
        comp_effective_from: this.formatDate(c.effective_from),
        comp_effective_to: c.effective_to
          ? this.formatDate(c.effective_to)
          : 'Present',
        comp_change_reason: this.sanitize(c.change_reason),
        comp_is_active: c.is_active ? 'Yes' : 'No',
      }),
    );

    // ── Document special fields
    context['promotion_effective_date'] = this.formatDate(
      request?.valid_from || request?.approved_at,
    );
    context['id_card_issue_date'] = this.formatDate(
      request?.approved_at || new Date(),
    );
    context['id_card_expiry_date'] = this.formatDate(request?.valid_to);
    context['document_fingerprint'] = this.sanitize(
      request?.request_reference || '',
    );

    // ── User provided data
    if (userProvidedData && Object.keys(userProvidedData).length > 0) {
      for (const [key, value] of Object.entries(userProvidedData)) {
        if (value === null || value === undefined || value === '') {
          context[key] = '';
          continue;
        }

        const strValue = String(value);

        if (this.isDateString(strValue)) {
          context[key] = this.formatDate(new Date(strValue));
          continue;
        }

        const isCurrencyField =
          key.includes('amount') ||
          key.includes('salary') ||
          key.includes('price') ||
          key.includes('loan') ||
          key.includes('guarantee');

        if (
          typeof value === 'number' ||
          (!isNaN(Number(value)) && strValue !== '')
        ) {
          const num = Number(value);
          if (isCurrencyField) {
            context[key] = this.formatCurrency(num);
            const inWordsKey = `${key}_in_words`;
            if (!userProvidedData[inWordsKey]) {
              context[inWordsKey] = this.numberToWords(num);
            }
          } else {
            context[key] = strValue;
          }
          continue;
        }

        context[key] = this.sanitize(strValue);
      }
    }

    return context;
  }

  // ================================================================
  // FILL TEMPLATE
  // ================================================================
  private async fillTemplate(
    templateBuffer: Buffer,
    data: Record<string, any>,
  ): Promise<Buffer> {
    try {
      const zip = new PizZip(templateBuffer);
      const doc = new Docxtemplater(zip, {
        paragraphLoop: true,
        linebreaks: false,
        delimiters: { start: '{{', end: '}}' },
        nullGetter: () => '',
      });
      doc.render(data);
      return doc.getZip().generate({
        type: 'nodebuffer',
        compression: 'DEFLATE',
        compressionOptions: { level: 6 },
      });
    } catch (error: any) {
      console.error('Template fill error:', error);
      if (error?.properties?.errors) {
        const templateErrors = error.properties.errors
          .map((e: any) => `${e.message} (${e.properties?.id || 'unknown'})`)
          .join(', ');
        throw new InternalServerErrorException(
          `Template rendering failed: ${templateErrors}`,
        );
      }
      throw new InternalServerErrorException(
        `Failed to fill template: ${error.message}`,
      );
    }
  }

  // =========================
  // GET GENERATED DOCUMENT
  // =========================
  async getGeneratedDocument(
    serviceRequestId: string,
    requestingEmployeeId?: string,
    isHrAdmin?: boolean,
    userId?: string,
  ): Promise<{ buffer: Buffer; fileName: string; mimeType: string }> {
    if (!serviceRequestId)
      throw new BadRequestException('Service request ID is required');

    const request = await this.prisma.service_requests.findUnique({
      where: { id: serviceRequestId },
      select: {
        id: true,
        employee_id: true,
        generated_file_path: true,
        generated_file_name: true,
        status: true,
        request_reference: true,
      },
    });

    if (!request) throw new NotFoundException('Service request not found');

    if (!isHrAdmin && request.employee_id !== requestingEmployeeId) {
      if (userId) {
        try {
          await this.auditService.log({
            userId,
            action: 'UNAUTHORIZED_DOCUMENT_ACCESS_ATTEMPT',
            entityType: 'SERVICE_REQUEST',
            entityId: serviceRequestId,
            newValues: {
              requestingEmployeeId,
              documentOwnerEmployeeId: request.employee_id,
            },
          });
        } catch (auditError) {
          console.error('[DocumentGenerator] Audit log failed:', auditError);
        }
      }
      throw new NotFoundException('You do not have access to this document');
    }

    if (!request.generated_file_path || !request.generated_file_name)
      throw new NotFoundException('Document has not been generated yet.');
    if (!['APPROVED', 'COMPLETED'].includes(request.status))
      throw new BadRequestException(
        `Document is not available. Status: ${request.status}`,
      );

    const fullPath = join(GENERATED_DOCS_DIR, request.generated_file_path);
    try {
      await fs.access(fullPath);
    } catch {
      throw new NotFoundException(
        'Generated document file not found on server.',
      );
    }

    let buffer: Buffer;
    try {
      buffer = await fs.readFile(fullPath);
      if (!buffer || buffer.length === 0)
        throw new InternalServerErrorException('Document file is empty');
    } catch (readError: any) {
      if (
        readError instanceof NotFoundException ||
        readError instanceof BadRequestException ||
        readError instanceof InternalServerErrorException
      )
        throw readError;
      throw new InternalServerErrorException(
        'Failed to read the document file.',
      );
    }

    if (userId) {
      try {
        await this.auditService.log({
          userId,
          action: 'DOWNLOAD_GENERATED_DOCUMENT',
          entityType: 'SERVICE_REQUEST',
          entityId: serviceRequestId,
          newValues: {
            fileName: request.generated_file_name,
            fileSize: buffer.length,
          },
        });
      } catch (auditError) {
        console.error('[DocumentGenerator] Audit log failed:', auditError);
      }
    }

    return {
      buffer,
      fileName: request.generated_file_name,
      mimeType: 'application/pdf',
    };
  }

  async analyzeTemplateFile(
    templateBuffer: Buffer,
    serviceTypeCode?: string,
  ): Promise<TemplateAnalysisResult> {
    return this.analyzeTemplate(templateBuffer, serviceTypeCode);
  }

  // =========================
  // UTILITY HELPERS
  // =========================

  private isDateString(value: string): boolean {
    if (!value || value.length < 8) return false;
    const isoDateRegex = /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}:\d{2})?/;
    if (isoDateRegex.test(value)) {
      const date = new Date(value);
      return !isNaN(date.getTime());
    }
    return false;
  }

  private sanitize(value: any): string {
    return this.templateValidator.sanitizeValue(value);
  }

  private formatDate(date: any): string {
    if (!date) return '';
    const d = new Date(date);
    if (isNaN(d.getTime())) return '';
    return d.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  }

  private formatDateShort(date: any): string {
    if (!date) return '';
    const d = new Date(date);
    if (isNaN(d.getTime())) return '';
    return d.toLocaleDateString('en-GB');
  }

  private formatDateLong(date: any): string {
    if (!date) return '';
    const d = new Date(date);
    if (isNaN(d.getTime())) return '';
    return d.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  }

  private formatCurrency(amount: any): string {
    if (amount === null || amount === undefined || amount === '') return '';
    const num = Number(amount);
    if (isNaN(num)) return '';
    return num.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  }

  private numberToWords(num: number): string {
    if (num === 0) return 'Zero Birr Only';
    if (isNaN(num)) return '';

    const ones = [
      '',
      'One',
      'Two',
      'Three',
      'Four',
      'Five',
      'Six',
      'Seven',
      'Eight',
      'Nine',
    ];
    const tens = [
      '',
      '',
      'Twenty',
      'Thirty',
      'Forty',
      'Fifty',
      'Sixty',
      'Seventy',
      'Eighty',
      'Ninety',
    ];
    const teens = [
      'Ten',
      'Eleven',
      'Twelve',
      'Thirteen',
      'Fourteen',
      'Fifteen',
      'Sixteen',
      'Seventeen',
      'Eighteen',
      'Nineteen',
    ];

    const convertHundreds = (n: number): string => {
      let str = '';
      if (n >= 100) {
        str += ones[Math.floor(n / 100)] + ' Hundred ';
        n %= 100;
      }
      if (n >= 10 && n < 20) {
        str += teens[n - 10];
      } else {
        str += tens[Math.floor(n / 10)];
        if (n % 10 > 0) str += ' ' + ones[n % 10];
      }
      return str.trim();
    };

    const intPart = Math.floor(Math.abs(num));
    const decimalPart = Math.round((Math.abs(num) - intPart) * 100);

    let result = '';
    if (intPart >= 1000000) {
      result += convertHundreds(Math.floor(intPart / 1000000)) + ' Million ';
    }
    if (intPart >= 1000) {
      result +=
        convertHundreds(Math.floor((intPart % 1000000) / 1000)) + ' Thousand ';
    }
    result += convertHundreds(intPart % 1000);
    if (decimalPart > 0) {
      result += ' and ' + convertHundreds(decimalPart) + '/100';
    }

    return result.replace(/\s+/g, ' ').trim() + ' Birr Only';
  }

  getAvailableVariables(serviceTypeCode: string): TemplateVariable[] {
    return getVariablesForServiceType(serviceTypeCode);
  }
}
