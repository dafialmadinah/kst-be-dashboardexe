import type { NextFunction, Request, Response } from 'express';
import { GlobalRole, KstRole } from '@prisma/client';
import { AppError } from '../errors/AppError';

export function requireGlobalRole(...allowedRoles: GlobalRole[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(new AppError(401, 'Unauthorized'));
    }

    if (req.user.globalRole === GlobalRole.SUPER_ADMIN || allowedRoles.includes(req.user.globalRole)) {
      return next();
    }

    return next(new AppError(403, 'Akses ditolak'));
  };
}

export const requireSuperAdmin = requireGlobalRole(GlobalRole.SUPER_ADMIN);

export function getUserKstRoles(req: Request, kstId: string) {
  return req.user?.roles?.[kstId] ?? [];
}

export function canReadKst(req: Request, kstId: string) {
  if (!req.user) return false;
  if (req.user.globalRole === GlobalRole.SUPER_ADMIN || req.user.globalRole === GlobalRole.MANAGEMENT) return true;
  return getUserKstRoles(req, kstId).some((role) =>
    [KstRole.ADMIN, KstRole.OPERATOR, KstRole.VIEWER].includes(role),
  );
}

export function canWriteKst(req: Request, kstId: string) {
  if (!req.user) return false;
  if (req.user.globalRole === GlobalRole.SUPER_ADMIN) return true;
  if (req.user.globalRole === GlobalRole.MANAGEMENT) return false;
  return getUserKstRoles(req, kstId).some((role) => role === KstRole.ADMIN || role === KstRole.OPERATOR);
}

export function canDeleteKstData(req: Request, kstId: string) {
  if (!req.user) return false;
  if (req.user.globalRole === GlobalRole.SUPER_ADMIN) return true;
  return getUserKstRoles(req, kstId).includes(KstRole.ADMIN);
}

export function canReadDashboard(req: Request) {
  if (!req.user) return false;
  if (req.user.globalRole === GlobalRole.SUPER_ADMIN || req.user.globalRole === GlobalRole.MANAGEMENT) return true;

  const kstId = typeof req.query.kstId === 'string' ? req.query.kstId : undefined;
  if (!kstId) return false;

  return getUserKstRoles(req, kstId).includes(KstRole.ADMIN);
}

export function requireDashboardAccess(req: Request, _res: Response, next: NextFunction) {
  if (canReadDashboard(req)) {
    return next();
  }

  return next(new AppError(403, 'Akses dashboard ditolak'));
}
