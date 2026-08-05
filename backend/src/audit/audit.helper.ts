import { Request } from 'express';
import { AuditService } from './audit.service';
import type { AuditLogCreateInput } from './audit.types';

/**
 * Extract client IP address from request
 */
export function getClientIp(request: Request): string | undefined {
  const forwarded = request.headers['x-forwarded-for'];
  if (typeof forwarded === 'string') {
    return forwarded.split(',')[0].trim();
  }
  return request.ip || request.socket?.remoteAddress;
}

/**
 * Extract user agent from request
 */
export function getUserAgent(request: Request): string | undefined {
  return request.headers['user-agent'];
}

/**
 * Create audit log with request context
 */
export async function logAuditWithContext(
  auditService: AuditService,
  request: Request,
  data: Omit<AuditLogCreateInput, 'ipAddress' | 'userAgent'>,
): Promise<void> {
  try {
    await auditService.log({
      ...data,
      ipAddress: getClientIp(request),
      userAgent: getUserAgent(request),
    });
  } catch (error) {
    console.error('Failed to create audit log:', error);
    // Don't throw - audit logging should not break main flow
  }
}

/**
 * Create audit log (simple version)
 */
export async function logAudit(
  auditService: AuditService,
  data: AuditLogCreateInput,
): Promise<void> {
  try {
    await auditService.log(data);
  } catch (error) {
    console.error('Failed to create audit log:', error);
  }
}

/**
 * Compute diff between old and new values
 */
export function computeDiff(
  oldValues: Record<string, any>,
  newValues: Record<string, any>,
): { oldValues: Record<string, any>; newValues: Record<string, any> } {
  const changedOld: Record<string, any> = {};
  const changedNew: Record<string, any> = {};

  const allKeys = new Set([
    ...Object.keys(oldValues || {}),
    ...Object.keys(newValues || {}),
  ]);

  for (const key of allKeys) {
    const oldVal = oldValues?.[key];
    const newVal = newValues?.[key];

    if (JSON.stringify(oldVal) !== JSON.stringify(newVal)) {
      if (oldVal !== undefined) changedOld[key] = oldVal;
      if (newVal !== undefined) changedNew[key] = newVal;
    }
  }

  return { oldValues: changedOld, newValues: changedNew };
}
