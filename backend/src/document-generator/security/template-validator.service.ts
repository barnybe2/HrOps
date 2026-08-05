// template-validator.service.ts
import { Injectable, BadRequestException } from '@nestjs/common';
import PizZip from 'pizzip';
import { getAllVariableKeys } from '../template-variables.config';

@Injectable()
export class TemplateValidatorService {
  private readonly MAX_TEMPLATE_SIZE = 10 * 1024 * 1024;

  private readonly ALLOWED_MIME_TYPES = [
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  ];

  private readonly DANGEROUS_PATTERNS = [
    /<w:altChunk/i,
    /<o:OLEObject/i,
    /javascript:/i,
    /vbscript:/i,
    /<w:attachedTemplate/i,
    /file:\/\//i,
    /<w:subDoc/i,
    /<w:frame/i,
    /macro/i,
    /\\x00/,
  ];

  // =========================
  // VALIDATE TEMPLATE FILE
  // =========================
  async validateTemplate(
    fileBuffer: Buffer,
    mimeType: string,
    fileName: string,
  ): Promise<{
    isValid: boolean;
    errors: string[];
    warnings: string[];
    variables: string[];
  }> {
    const errors: string[] = [];
    const warnings: string[] = [];
    const detectedVariables: string[] = [];

    if (fileBuffer.length > this.MAX_TEMPLATE_SIZE) {
      errors.push(
        `File size exceeds maximum allowed (${this.MAX_TEMPLATE_SIZE / 1024 / 1024}MB)`,
      );
    }

    if (!this.ALLOWED_MIME_TYPES.includes(mimeType)) {
      errors.push('Invalid file type. Only DOCX files are allowed.');
    }

    if (!fileName.toLowerCase().endsWith('.docx')) {
      errors.push('File must have .docx extension');
    }

    try {
      const zip = new PizZip(fileBuffer);

      const requiredFiles = ['[Content_Types].xml', 'word/document.xml'];
      for (const file of requiredFiles) {
        if (!zip.files[file]) {
          errors.push(`Invalid DOCX structure: missing ${file}`);
        }
      }

      const documentXml = zip.files['word/document.xml'];
      if (documentXml) {
        const content = documentXml.asText();

        for (const pattern of this.DANGEROUS_PATTERNS) {
          if (pattern.test(content)) {
            errors.push(`Security risk detected: ${pattern.source}`);
          }
        }

        const variablePattern = /\{\{([a-zA-Z_][a-zA-Z0-9_]*)\}\}/g;
        let match;
        while ((match = variablePattern.exec(content)) !== null) {
          detectedVariables.push(match[1]);
        }

        const allowedVariables = getAllVariableKeys();
        const unknownVariables = detectedVariables.filter(
          (v) => !allowedVariables.includes(v),
        );
        if (unknownVariables.length > 0) {
          warnings.push(
            `Unknown variables detected: ${unknownVariables.join(', ')}. These will not be replaced.`,
          );
        }
      }

      if (zip.files['word/vbaProject.bin']) {
        errors.push(
          'Template contains macros which are not allowed for security reasons',
        );
      }

      const relsFile = zip.files['word/_rels/document.xml.rels'];
      if (relsFile) {
        const relsContent = relsFile.asText();
        if (/TargetMode="External"/i.test(relsContent)) {
          warnings.push('Template contains external references');
        }
      }
    } catch (error) {
      errors.push(`Failed to parse DOCX file: ${error.message}`);
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
      variables: [...new Set(detectedVariables)],
    };
  }

  // =========================
  // SANITIZE VALUE FOR INJECTION
  // =========================
  sanitizeValue(value: any): string {
    if (value === null || value === undefined) {
      return '';
    }

    let str = String(value);

    // Remove any XML/HTML-like tags (strip only, do NOT escape)
    str = str.replace(/<[^>]*>/g, '');

    // Remove control characters (except newlines \n, carriage returns \r, and tabs \t)
    str = str.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '');

    // Limit length to prevent DoS
    const MAX_VALUE_LENGTH = 10000;
    if (str.length > MAX_VALUE_LENGTH) {
      str = str.substring(0, MAX_VALUE_LENGTH) + '...';
    }

    // DO NOT escape & < > " ' here — Docxtemplater handles XML escaping
    // internally when it renders values into the DOCX XML. Pre-escaping
    // causes double-escaping which corrupts the document XML and causes
    // LibreOffice to reflow/compact the entire document on conversion.

    return str;
  }

  // =========================
  // VALIDATE DATA BEFORE GENERATION
  // =========================
  validateGenerationData(
    data: Record<string, any>,
    requiredVariables: string[],
  ): void {
    const missingRequired = requiredVariables.filter(
      (key) => !data[key] || data[key] === '',
    );

    if (missingRequired.length > 0) {
      throw new BadRequestException(
        `Missing required data: ${missingRequired.join(', ')}`,
      );
    }
  }
}
