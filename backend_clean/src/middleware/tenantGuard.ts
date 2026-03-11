import { Request, Response, NextFunction } from 'express';
import { ForbiddenError, UnauthorizedError } from '../utils/errors';

/**
 * Tenant isolation middleware.
 * Ensures non-SUPER_ADMIN users have a tenantId in their JWT.
 * Attaches tenantId to the request for downstream query filtering.
 */
export function tenantGuard(req: Request, _res: Response, next: NextFunction) {
  if (!req.user) {
    return next(new UnauthorizedError('Authentication required'));
  }

  // SUPER_ADMIN bypasses tenant isolation
  if (req.user.role === 'SUPER_ADMIN') {
    return next();
  }

  // All other roles MUST have a tenantId
  if (!req.user.tenantId) {
    return next(new ForbiddenError('No tenant associated with this account'));
  }

  next();
}

/**
 * Helper to get the tenantId for database queries.
 * For SUPER_ADMIN, returns undefined (no filter).
 * For all others, returns their tenantId.
 */
export function getTenantFilter(req: Request): { tenantId: string } | {} {
  if (req.user?.role === 'SUPER_ADMIN') {
    return {};
  }
  return { tenantId: req.user!.tenantId! };
}

/**
 * Get the tenantId from the request. Throws if not present (non-SUPER_ADMIN).
 */
export function requireTenantId(req: Request): string {
  if (!req.user?.tenantId) {
    throw new ForbiddenError('Tenant context required');
  }
  return req.user.tenantId;
}
