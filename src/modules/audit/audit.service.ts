import type { Request } from 'express';
import { Prisma } from '@prisma/client';
import { prisma } from '../../config/database';
import { logger } from '../../config/logger';
import { AppError } from '../../common/errors/AppError';

export interface AuditLogInput {
  userId?: string | null;
  action: string;
  targetType?: string | null;
  targetId?: string | null;
  kstId?: string | null;
  description: string;
  metadata?: Prisma.InputJsonValue;
  ipAddress?: string | null;
  userAgent?: string | null;
}

export function getAuditContext(req: Request) {
  return {
    userId: req.user?.sub ?? null,
    ipAddress: req.ip,
    userAgent: req.get('user-agent') ?? null,
  };
}

export const auditService = {
  async create(input: AuditLogInput) {
    try {
      return await prisma.auditLog.create({
        data: {
          userId: input.userId ?? null,
          action: input.action,
          targetType: input.targetType ?? null,
          targetId: input.targetId ?? null,
          kstId: input.kstId ?? null,
          description: input.description,
          metadata: input.metadata ?? Prisma.JsonNull,
          ipAddress: input.ipAddress ?? null,
          userAgent: input.userAgent ?? null,
        },
      });
    } catch (error) {
      logger.warn({ error, action: input.action }, 'Gagal menulis audit log');
      return null;
    }
  },

  async list(query: {
    page: number;
    limit: number;
    action?: string;
    userId?: string;
    kstId?: string;
    startDate?: string;
    endDate?: string;
  }) {
    const where: Prisma.AuditLogWhereInput = {
      ...(query.action ? { action: query.action } : {}),
      ...(query.userId ? { userId: query.userId } : {}),
      ...(query.kstId ? { kstId: query.kstId } : {}),
      ...(query.startDate || query.endDate
        ? {
            createdAt: {
              ...(query.startDate ? { gte: new Date(query.startDate) } : {}),
              ...(query.endDate ? { lte: new Date(query.endDate) } : {}),
            },
          }
        : {}),
    };

    const [items, total] = await prisma.$transaction([
      prisma.auditLog.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      prisma.auditLog.count({ where }),
    ]);

    return {
      items,
      page: query.page,
      limit: query.limit,
      total,
      hasNext: query.page * query.limit < total,
    };
  },

  async findById(id: string) {
    const auditLog = await prisma.auditLog.findUnique({ where: { id } });
    if (!auditLog) {
      throw new AppError(404, 'Audit log tidak ditemukan');
    }

    return auditLog;
  },
};
