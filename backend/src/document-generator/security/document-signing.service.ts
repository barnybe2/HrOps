import { Injectable } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';

@Injectable()
export class DocumentSigningService {
  private readonly BCRYPT_ROUNDS = 12;

  // =========================
  // GENERATE DOCUMENT SIGNATURE
  // Uses bcrypt for the signing hash (resistant to rainbow tables)
  // Uses HMAC-SHA512 for file integrity (fast verification)
  // =========================
  async signDocument(
    pdfBuffer: Buffer,
    metadata: {
      documentNumber: string;
      employeeId: string;
      generatedAt: string;
      generatedBy: string;
      requestId: string;
    },
  ): Promise<{
    integrityHash: string;
    signatureHash: string;
    fingerprint: string;
  }> {
    // 1. File integrity hash using HMAC-SHA512 (for fast verification)
    const signingKey =
      process.env.DOCUMENT_SIGNING_KEY ||
      'change-this-to-a-secure-key-min-64-chars';
    const integrityHash = crypto
      .createHmac('sha512', signingKey)
      .update(pdfBuffer)
      .digest('hex');

    // 2. Document fingerprint (unique identifier derived from metadata + content)
    const fingerprintPayload = [
      metadata.documentNumber,
      metadata.employeeId,
      metadata.generatedAt,
      metadata.requestId,
      integrityHash.substring(0, 32),
    ].join(':');

    // 3. Bcrypt signature of the fingerprint (tamper-proof, non-reversible)
    const signatureHash = await bcrypt.hash(
      fingerprintPayload,
      this.BCRYPT_ROUNDS,
    );

    // 4. Short fingerprint for display/reference
    const fingerprint = crypto
      .createHash('sha256')
      .update(fingerprintPayload)
      .digest('hex')
      .substring(0, 16)
      .toUpperCase();

    return {
      integrityHash,
      signatureHash,
      fingerprint,
    };
  }

  // =========================
  // VERIFY DOCUMENT INTEGRITY
  // Step 1: Check file content hasn't changed (HMAC-SHA512)
  // Step 2: Verify bcrypt signature matches metadata
  // =========================
  async verifyDocument(
    pdfBuffer: Buffer,
    metadata: {
      documentNumber: string;
      employeeId: string;
      generatedAt: string;
      requestId: string;
    },
    storedIntegrityHash: string,
    storedSignatureHash: string,
  ): Promise<{
    isValid: boolean;
    integrityValid: boolean;
    signatureValid: boolean;
    reason?: string;
  }> {
    // 1. Verify file integrity (fast check)
    const signingKey =
      process.env.DOCUMENT_SIGNING_KEY ||
      'change-this-to-a-secure-key-min-64-chars';
    const currentIntegrityHash = crypto
      .createHmac('sha512', signingKey)
      .update(pdfBuffer)
      .digest('hex');

    const integrityValid = currentIntegrityHash === storedIntegrityHash;

    if (!integrityValid) {
      return {
        isValid: false,
        integrityValid: false,
        signatureValid: false,
        reason: 'Document file has been tampered with or corrupted',
      };
    }

    // 2. Verify bcrypt signature (proves metadata hasn't changed)
    const fingerprintPayload = [
      metadata.documentNumber,
      metadata.employeeId,
      metadata.generatedAt,
      metadata.requestId,
      storedIntegrityHash.substring(0, 32),
    ].join(':');

    const signatureValid = await bcrypt.compare(
      fingerprintPayload,
      storedSignatureHash,
    );

    return {
      isValid: integrityValid && signatureValid,
      integrityValid,
      signatureValid,
      reason: !signatureValid
        ? 'Document metadata signature is invalid'
        : undefined,
    };
  }
}
