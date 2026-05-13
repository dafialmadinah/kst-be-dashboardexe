import type { Request } from 'express';
import { GlobalRole, KstRole } from '@prisma/client';
import { prisma } from '../../config/database';
import { AppError } from '../../common/errors/AppError';
import { auditService } from '../audit/audit.service';

export type MasterResource =
  | 'projects'
  | 'partners'
  | 'products'
  | 'research-outputs'
  | 'sustainability-indicators';

const resourceConfig: Record<
  MasterResource,
  {
    model: any;
    targetType: string;
    searchFields: string[];
    supportsYear: boolean;
  }
> = {
  projects: {
    model: prisma.masterProject,
    targetType: 'master_projects',
    searchFields: ['title'],
    supportsYear: true,
  },
  partners: {
    model: prisma.masterPartner,
    targetType: 'master_partners',
    searchFields: ['name', 'type'],
    supportsYear: false,
  },
  products: {
    model: prisma.masterProduct,
    targetType: 'master_products',
    searchFields: ['name', 'commercializationStatus'],
    supportsYear: false,
  },
  'research-outputs': {
    model: prisma.masterResearchOutput,
    targetType: 'master_research_outputs',
    searchFields: ['title'],
    supportsYear: true,
  },
  'sustainability-indicators': {
    model: prisma.masterSustainabilityIndicator,
    targetType: 'master_sustainability_indicators',
    searchFields: ['name', 'unit'],
    supportsYear: true,
  },
};

function userRolesFor(req: Request, kstId: string) {
  return req.user?.roles?.[kstId] ?? [];
}

function canRead(req: Request, kstId: string) {
  if (!req.user) return false;
  if (req.user.globalRole === GlobalRole.SUPER_ADMIN || req.user.globalRole === GlobalRole.MANAGEMENT) return true;
  return userRolesFor(req, kstId).some((role) => [KstRole.ADMIN, KstRole.OPERATOR, KstRole.VIEWER].includes(role));
}

function canWrite(req: Request, kstId: string) {
  if (!req.user) return false;
  if (req.user.globalRole === GlobalRole.SUPER_ADMIN) return true;
  if (req.user.globalRole === GlobalRole.MANAGEMENT) return false;
  return userRolesFor(req, kstId).some((role) => role === KstRole.ADMIN || role === KstRole.OPERATOR);
}

function canDelete(req: Request, kstId: string) {
  if (!req.user) return false;
  if (req.user.globalRole === GlobalRole.SUPER_ADMIN) return true;
  if (req.user.globalRole === GlobalRole.MANAGEMENT) return false;
  return userRolesFor(req, kstId).includes(KstRole.ADMIN);
}

function accessibleKstIds(req: Request) {
  if (!req.user) return [];
  if (req.user.globalRole === GlobalRole.SUPER_ADMIN || req.user.globalRole === GlobalRole.MANAGEMENT) return undefined;
  return Object.keys(req.user.roles ?? {});
}

function buildSearchWhere(fields: string[], search?: string) {
  if (!search) return {};
  return {
    OR: fields.map((field) => ({
      [field]: {
        contains: search,
        mode: 'insensitive',
      },
    })),
  };
}

async function ensureKstExists(kstId: string) {
  const exists = await prisma.kst.findUnique({ where: { id: kstId }, select: { id: true } });
  if (!exists) {
    throw new AppError(400, 'KST tidak ditemukan');
  }
}

async function findItemOrThrow(resource: MasterResource, id: string) {
  const item = await resourceConfig[resource].model.findUnique({ where: { id } });
  if (!item) {
    throw new AppError(404, 'Data master tidak ditemukan');
  }
  return item;
}

export const masterDataService = {
  async list(
    resource: MasterResource,
    query: { page: number; limit: number; kstId?: string; search?: string; year?: number },
    req: Request,
  ) {
    const config = resourceConfig[resource];
    const allowedKstIds = accessibleKstIds(req);

    if (query.kstId && !canRead(req, query.kstId)) {
      throw new AppError(403, 'Akses baca master data ditolak');
    }

    if (!query.kstId && Array.isArray(allowedKstIds) && allowedKstIds.length === 0) {
      return {
        items: [],
        page: query.page,
        limit: query.limit,
        total: 0,
        hasNext: false,
      };
    }

    const where: Record<string, any> = {
      ...(query.kstId ? { kstId: query.kstId } : {}),
      ...(!query.kstId && Array.isArray(allowedKstIds) ? { kstId: { in: allowedKstIds } } : {}),
      ...(config.supportsYear && query.year ? { year: query.year } : {}),
      ...buildSearchWhere(config.searchFields, query.search),
    };

    const [items, total] = await prisma.$transaction([
      config.model.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      config.model.count({ where }),
    ]);

    return {
      items,
      page: query.page,
      limit: query.limit,
      total,
      hasNext: query.page * query.limit < total,
    };
  },

  async detail(resource: MasterResource, id: string, req: Request) {
    const item = await findItemOrThrow(resource, id);
    if (!canRead(req, item.kstId)) {
      throw new AppError(403, 'Akses baca master data ditolak');
    }
    return item;
  },

  async create(resource: MasterResource, input: any, req: Request) {
    if (!canWrite(req, input.kstId)) {
      throw new AppError(403, 'Akses tulis master data ditolak');
    }

    await ensureKstExists(input.kstId);
    const item = await resourceConfig[resource].model.create({ data: input });

    await auditService.create({
      userId: req.user?.sub ?? null,
      ipAddress: req.ip,
      userAgent: req.get('user-agent') ?? null,
      action: 'MASTER_DATA_CREATE',
      targetType: resourceConfig[resource].targetType,
      targetId: item.id,
      kstId: item.kstId,
      description: `Master data ${resource} dibuat`,
    });

    return item;
  },

  async update(resource: MasterResource, id: string, input: any, req: Request) {
    const current = await findItemOrThrow(resource, id);
    const targetKstId = input.kstId ?? current.kstId;

    if (!canWrite(req, current.kstId) || !canWrite(req, targetKstId)) {
      throw new AppError(403, 'Akses update master data ditolak');
    }

    if (input.kstId) {
      await ensureKstExists(input.kstId);
    }

    const item = await resourceConfig[resource].model.update({
      where: { id },
      data: input,
    });

    await auditService.create({
      userId: req.user?.sub ?? null,
      ipAddress: req.ip,
      userAgent: req.get('user-agent') ?? null,
      action: 'MASTER_DATA_UPDATE',
      targetType: resourceConfig[resource].targetType,
      targetId: item.id,
      kstId: item.kstId,
      description: `Master data ${resource} diperbarui`,
    });

    return item;
  },

  async delete(resource: MasterResource, id: string, req: Request) {
    const current = await findItemOrThrow(resource, id);
    if (!canDelete(req, current.kstId)) {
      throw new AppError(403, 'Akses hapus master data ditolak');
    }

    const item = await resourceConfig[resource].model.delete({ where: { id } });

    await auditService.create({
      userId: req.user?.sub ?? null,
      ipAddress: req.ip,
      userAgent: req.get('user-agent') ?? null,
      action: 'MASTER_DATA_DELETE',
      targetType: resourceConfig[resource].targetType,
      targetId: item.id,
      kstId: item.kstId,
      description: `Master data ${resource} dihapus`,
    });

    return item;
  },
};
