import {
  Injectable,
  BadRequestException,
  ForbiddenException,
  PayloadTooLargeException,
} from '@nestjs/common';
import { promises as fs } from 'fs';
import { join, extname, basename } from 'path';
import * as crypto from 'crypto';
import { fileTypeFromBuffer } from 'file-type';
import * as mime from 'mime-types';

import { FILE_UPLOAD_CONFIG } from './file-upload.config';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';

interface FileValidationResult {
  isValid: boolean;
  errors: string[];
  sanitizedFileName: string;
  detectedMimeType: string | null;
  fileHash: string;
}

interface RateLimitResult {
  allowed: boolean;
  remainingUploads: number;
  resetTime: Date;
}

@Injectable()
export class FileSecurityService {
  // In-memory rate limit store (use Redis in production)
  private rateLimitStore: Map<string, { count: number; resetTime: Date }> =
    new Map();

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {
    this.ensureDirectories();
  }

  // =========================
  // ENSURE UPLOAD DIRECTORIES EXIST
  // =========================
  private async ensureDirectories() {
    try {
      await fs.mkdir(FILE_UPLOAD_CONFIG.UPLOAD_DIR, { recursive: true });
      await fs.mkdir(FILE_UPLOAD_CONFIG.QUARANTINE_DIR, { recursive: true });
    } catch (error) {
      console.error('Failed to create upload directories:', error);
    }
  }

  // =========================
  // VALIDATE FILE COMPLETELY
  // =========================
  async validateFile(
    file: Express.Multer.File,
    employeeId: string,
    actor: { userId?: string; username?: string },
  ): Promise<FileValidationResult> {
    const errors: string[] = [];

    // 1. Check if file exists
    if (!file || !file.buffer) {
      throw new BadRequestException('No file provided');
    }

    // 2. Validate file size
    if (file.size > FILE_UPLOAD_CONFIG.MAX_FILE_SIZE) {
      const maxSizeMB = FILE_UPLOAD_CONFIG.MAX_FILE_SIZE / (1024 * 1024);
      throw new PayloadTooLargeException(
        `File size exceeds maximum allowed size of ${maxSizeMB}MB`,
      );
    }

    // 3. Validate file extension
    const fileExtension = extname(file.originalname).toLowerCase();
    if (FILE_UPLOAD_CONFIG.BLOCKED_EXTENSIONS.includes(fileExtension)) {
      await this.logSecurityEvent(
        'BLOCKED_EXTENSION_UPLOAD_ATTEMPT',
        employeeId,
        actor,
        {
          fileName: file.originalname,
          extension: fileExtension,
        },
      );
      throw new ForbiddenException(
        `File type "${fileExtension}" is not allowed for security reasons`,
      );
    }

    if (!FILE_UPLOAD_CONFIG.ALLOWED_EXTENSIONS.includes(fileExtension)) {
      errors.push(
        `File extension "${fileExtension}" is not in the allowed list`,
      );
    }

    // 4. Detect actual MIME type from file content (magic bytes)
    const detectedType = await fileTypeFromBuffer(file.buffer);
    const detectedMimeType = detectedType?.mime || null;

    // 5. Validate MIME type matches extension
    const expectedMimeType = mime.lookup(file.originalname);
    if (detectedMimeType && expectedMimeType) {
      if (detectedMimeType !== expectedMimeType) {
        // Potential file extension spoofing
        await this.logSecurityEvent('MIME_TYPE_MISMATCH', employeeId, actor, {
          fileName: file.originalname,
          declaredMime: file.mimetype,
          expectedMime: expectedMimeType,
          detectedMime: detectedMimeType,
        });
        errors.push(
          `File content does not match the file extension. Detected: ${detectedMimeType}, Expected: ${expectedMimeType}`,
        );
      }
    }

    // 6. Validate declared MIME type
    if (
      !FILE_UPLOAD_CONFIG.ALLOWED_MIME_TYPES.includes(file.mimetype) &&
      (!detectedMimeType ||
        !FILE_UPLOAD_CONFIG.ALLOWED_MIME_TYPES.includes(detectedMimeType))
    ) {
      errors.push(`MIME type "${file.mimetype}" is not allowed`);
    }

    // 7. Check for null bytes in filename (path traversal attack)
    if (file.originalname.includes('\0')) {
      await this.logSecurityEvent(
        'NULL_BYTE_INJECTION_ATTEMPT',
        employeeId,
        actor,
        { fileName: file.originalname },
      );
      throw new ForbiddenException('Invalid filename detected');
    }

    // 8. Check for path traversal attempts
    if (
      file.originalname.includes('..') ||
      file.originalname.includes('/') ||
      file.originalname.includes('\\')
    ) {
      await this.logSecurityEvent('PATH_TRAVERSAL_ATTEMPT', employeeId, actor, {
        fileName: file.originalname,
      });
      throw new ForbiddenException('Invalid filename detected');
    }

    // 9. Sanitize filename
    const sanitizedFileName = this.sanitizeFileName(
      file.originalname,
      employeeId,
    );

    // 10. Generate file hash for integrity and duplicate detection
    const fileHash = this.generateFileHash(file.buffer);

    // 11. Scan for malicious content patterns
    const hasMaliciousContent = await this.scanForMaliciousContent(
      file.buffer,
      file.mimetype,
    );
    if (hasMaliciousContent) {
      await this.logSecurityEvent(
        'MALICIOUS_CONTENT_DETECTED',
        employeeId,
        actor,
        {
          fileName: file.originalname,
          fileHash,
        },
      );
      throw new ForbiddenException(
        'File contains potentially malicious content',
      );
    }

    const isValid = errors.length === 0;

    return {
      isValid,
      errors,
      sanitizedFileName,
      detectedMimeType,
      fileHash,
    };
  }

  // =========================
  // SANITIZE FILENAME
  // =========================
  sanitizeFileName(originalName: string, employeeId: string): string {
    // Get extension
    const extension = extname(originalName).toLowerCase();

    // Get base name and sanitize
    let baseName = basename(originalName, extension);

    // Remove dangerous characters
    baseName = baseName
      .replace(/[^a-zA-Z0-9._-]/g, '_') // Only allow safe characters
      .replace(/\.+/g, '.') // Remove multiple dots
      .replace(/_+/g, '_') // Remove multiple underscores
      .replace(/^[._-]+/, '') // Remove leading dots, underscores, hyphens
      .replace(/[._-]+$/, '') // Remove trailing dots, underscores, hyphens
      .substring(0, 50); // Limit base name length

    // If base name is empty after sanitization, use generic name
    if (!baseName) {
      baseName = 'document';
    }

    // Generate unique identifier
    const timestamp = Date.now();
    const randomId = crypto.randomBytes(8).toString('hex');

    // Construct final filename: employeeId_baseName_timestamp_random.ext
    const sanitizedFileName = `${employeeId}_${baseName}_${timestamp}_${randomId}${extension}`;

    // Ensure total length doesn't exceed limit
    if (sanitizedFileName.length > FILE_UPLOAD_CONFIG.MAX_FILENAME_LENGTH) {
      const truncatedBase = baseName.substring(0, 30);
      return `${employeeId}_${truncatedBase}_${timestamp}_${randomId}${extension}`;
    }

    return sanitizedFileName;
  }

  // =========================
  // GENERATE FILE HASH
  // =========================
  generateFileHash(buffer: Buffer): string {
    return crypto.createHash('sha256').update(buffer).digest('hex');
  }

  // =========================
  // SCAN FOR MALICIOUS CONTENT
  // =========================
  async scanForMaliciousContent(
    buffer: Buffer,
    mimeType: string,
  ): Promise<boolean> {
    const content = buffer.toString('utf8', 0, Math.min(buffer.length, 10000));

    // Patterns that indicate malicious content
    const maliciousPatterns = [
      // Script injection
      /<script[\s\S]*?>[\s\S]*?<\/script>/gi,
      /javascript:/gi,
      /vbscript:/gi,
      /on\w+\s*=/gi, // onclick=, onerror=, etc.

      // PHP code
      /<\?php/gi,
      /<\?=/gi,

      // Shell commands
      /\b(eval|exec|system|shell_exec|passthru|popen|proc_open)\s*\(/gi,

      // SQL injection patterns in file content
      /(\bUNION\b.*\bSELECT\b|\bDROP\b.*\bTABLE\b|\bINSERT\b.*\bINTO\b)/gi,

      // Embedded executables (PE header)
      /MZ[\x00-\xFF]{0,100}This program/,

      // Common malware signatures
      /EICAR-STANDARD-ANTIVIRUS-TEST-FILE/i,
    ];

    for (const pattern of maliciousPatterns) {
      if (pattern.test(content)) {
        return true;
      }
    }

    // Check for embedded executables in images/documents
    if (mimeType.startsWith('image/') || mimeType === 'application/pdf') {
      // Check for PHP in image
      if (/<\?php/i.test(content) || /<\?=/i.test(content)) {
        return true;
      }

      // Check for JavaScript in PDF
      if (mimeType === 'application/pdf') {
        if (/\/JavaScript/i.test(content) || /\/JS\s/i.test(content)) {
          return true;
        }
      }
    }

    return false;
  }

  // =========================
  // CHECK RATE LIMIT
  // =========================
  async checkRateLimit(
    employeeId: string,
    actor: { userId?: string; username?: string },
  ): Promise<RateLimitResult> {
    const key = `upload_${employeeId}`;
    const now = new Date();
    const resetTime = new Date(now.getTime() + 60 * 1000); // 1 minute

    const existing = this.rateLimitStore.get(key);

    if (!existing || existing.resetTime < now) {
      // Reset or create new entry
      this.rateLimitStore.set(key, { count: 1, resetTime });
      return {
        allowed: true,
        remainingUploads:
          FILE_UPLOAD_CONFIG.RATE_LIMIT.MAX_UPLOADS_PER_MINUTE - 1,
        resetTime,
      };
    }

    if (
      existing.count >= FILE_UPLOAD_CONFIG.RATE_LIMIT.MAX_UPLOADS_PER_MINUTE
    ) {
      await this.logSecurityEvent('RATE_LIMIT_EXCEEDED', employeeId, actor, {
        count: existing.count,
        limit: FILE_UPLOAD_CONFIG.RATE_LIMIT.MAX_UPLOADS_PER_MINUTE,
      });

      return {
        allowed: false,
        remainingUploads: 0,
        resetTime: existing.resetTime,
      };
    }

    existing.count++;
    this.rateLimitStore.set(key, existing);

    return {
      allowed: true,
      remainingUploads:
        FILE_UPLOAD_CONFIG.RATE_LIMIT.MAX_UPLOADS_PER_MINUTE - existing.count,
      resetTime: existing.resetTime,
    };
  }

  // =========================
  // SAVE FILE SECURELY
  // =========================
  async saveFileSecurely(
    buffer: Buffer,
    sanitizedFileName: string,
  ): Promise<{ filePath: string; relativePath: string }> {
    // Create date-based subdirectory for organization
    const now = new Date();
    const yearMonth = `${now.getFullYear()}/${String(now.getMonth() + 1).padStart(2, '0')}`;
    const subDir = join(FILE_UPLOAD_CONFIG.UPLOAD_DIR, yearMonth);

    // Ensure subdirectory exists
    await fs.mkdir(subDir, { recursive: true });

    const filePath = join(subDir, sanitizedFileName);
    const relativePath = join(yearMonth, sanitizedFileName);

    // Write file with restricted permissions (owner read/write only)
    await fs.writeFile(filePath, buffer, { mode: 0o600 });

    return { filePath, relativePath };
  }

  // =========================
  // QUARANTINE SUSPICIOUS FILE
  // =========================
  async quarantineFile(
    buffer: Buffer,
    originalFileName: string,
    reason: string,
    employeeId: string,
    actor: { userId?: string; username?: string },
  ): Promise<void> {
    const timestamp = Date.now();
    const randomId = crypto.randomBytes(8).toString('hex');
    const quarantineName = `QUARANTINE_${employeeId}_${timestamp}_${randomId}`;

    const quarantinePath = join(
      FILE_UPLOAD_CONFIG.QUARANTINE_DIR,
      quarantineName,
    );

    // Save file to quarantine
    await fs.writeFile(quarantinePath, buffer, { mode: 0o600 });

    // Save metadata
    const metadataPath = `${quarantinePath}.meta.json`;
    const metadata = {
      originalFileName,
      employeeId,
      actor,
      reason,
      timestamp: new Date().toISOString(),
      fileHash: this.generateFileHash(buffer),
      fileSize: buffer.length,
    };
    await fs.writeFile(metadataPath, JSON.stringify(metadata, null, 2), {
      mode: 0o600,
    });

    await this.logSecurityEvent('FILE_QUARANTINED', employeeId, actor, {
      originalFileName,
      reason,
      quarantinePath,
    });
  }

  // =========================
  // DELETE FILE SECURELY
  // =========================
  async deleteFileSecurely(filePath: string): Promise<void> {
    try {
      // Overwrite file with random data before deletion (secure delete)
      const stats = await fs.stat(filePath);
      const randomData = crypto.randomBytes(stats.size);
      await fs.writeFile(filePath, randomData);

      // Delete the file
      await fs.unlink(filePath);
    } catch (error) {
      console.error('Failed to securely delete file:', error);
      throw error;
    }
  }

  async verifyFileAccess(
    documentId: string,
    requestingEmployeeId: string,
    isHrAdmin: boolean,
  ): Promise<boolean> {
    const document = await this.prisma.employee_documents.findUnique({
      where: { id: documentId },
      select: {
        employee_id: true,
        uploaded_by_employee_id: true,
        is_active: true,
      },
    });

    if (!document || !document.is_active) {
      return false;
    }

    // HR Admin can access all documents
    if (isHrAdmin) {
      return true;
    }

    // STRICT: Employee can ONLY access documents where they are the owner
    // NOT the uploader — the actual employee the document belongs to
    return document.employee_id === requestingEmployeeId;
  }

  // =========================
  // GENERATE SIGNED DOWNLOAD URL
  // =========================
  generateSignedDownloadToken(
    documentId: string,
    employeeId: string,
    expiresInMinutes: number = 15,
  ): string {
    const payload = {
      documentId,
      employeeId,
      expires: Date.now() + expiresInMinutes * 60 * 1000,
    };

    const secret = process.env.FILE_DOWNLOAD_SECRET || 'your-secret-key';
    const data = JSON.stringify(payload);
    const signature = crypto
      .createHmac('sha256', secret)
      .update(data)
      .digest('hex');

    const token = Buffer.from(`${data}.${signature}`).toString('base64url');
    return token;
  }

  // =========================
  // VERIFY SIGNED DOWNLOAD TOKEN
  // =========================
  verifySignedDownloadToken(
    token: string,
  ): { documentId: string; employeeId: string } | null {
    try {
      const decoded = Buffer.from(token, 'base64url').toString('utf8');
      const [data, signature] = decoded.split('.');

      const secret = process.env.FILE_DOWNLOAD_SECRET || 'your-secret-key';
      const expectedSignature = crypto
        .createHmac('sha256', secret)
        .update(data)
        .digest('hex');

      if (signature !== expectedSignature) {
        return null; // Invalid signature
      }

      const payload = JSON.parse(data);

      if (payload.expires < Date.now()) {
        return null; // Token expired
      }

      return {
        documentId: payload.documentId,
        employeeId: payload.employeeId,
      };
    } catch {
      return null;
    }
  }

  // =========================
  // LOG SECURITY EVENT
  // =========================
  private async logSecurityEvent(
    eventType: string,
    employeeId: string,
    actor: { userId?: string; username?: string },
    details: Record<string, any>,
  ): Promise<void> {
    await this.auditService.log({
      userId: actor.userId,
      username: actor.username,
      action: `SECURITY_${eventType}`,
      entityType: 'FILE_UPLOAD',
      entityId: employeeId,
      newValues: {
        eventType,
        timestamp: new Date().toISOString(),
        ipAddress: details.ipAddress,
        ...details,
      },
    });

    // Also log to console for immediate visibility
    console.warn(`[SECURITY] ${eventType}:`, {
      employeeId,
      actor: actor.username,
      ...details,
    });
  }

  // =========================
  // CHECK FOR DUPLICATE FILE
  // =========================
  async checkDuplicateFile(
    fileHash: string,
    employeeId: string,
    documentTypeId: string,
  ): Promise<{ isDuplicate: boolean; existingDocumentId?: string }> {
    // Check if exact same file already exists for this employee and document type
    const existing = await this.prisma.employee_documents.findFirst({
      where: {
        employee_id: employeeId,
        document_type_id: documentTypeId,
        is_active: true,
      },
    });

    // In a real implementation, you'd store and compare file hashes
    // This is a simplified check
    if (existing) {
      return { isDuplicate: false, existingDocumentId: existing.id };
    }

    return { isDuplicate: false };
  }
}
