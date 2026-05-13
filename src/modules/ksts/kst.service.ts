import { KstStatus, Prisma } from '@prisma/client';
import { prisma } from '../../config/database';
import { AppError } from '../../common/errors/AppError';
import { auditService } from '../audit/audit.service';

function kstSelect() {
  return {
    id: true,
    name: true,
    description: true,
    backendUrl: true,
    websiteUrl: true,
    iconUri: true,
    status: true,
    createdAt: true,
    updatedAt: true,
  } satisfies Prisma.KstSelect;
}

async function findKstOrThrow(id: string) {
  const kst = await prisma.kst.findUnique({
    where: { id },
    select: kstSelect(),
  });

  if (!kst) {
    throw new AppError(404, 'KST tidak ditemukan');
  }

  return kst;
}

export const kstService = {
  async list(query: { page: number; limit: number; search?: string; status?: KstStatus }) {
    const where: Prisma.KstWhereInput = {
      ...(query.status ? { status: query.status } : {}),
      ...(query.search
        ? {
            OR: [
              { id: { contains: query.search, mode: 'insensitive' } },
              { name: { contains: query.search, mode: 'insensitive' } },
              { description: { contains: query.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    return prisma.kst.findMany({
      where,
      select: kstSelect(),
      orderBy: { id: 'asc' },
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    });
  },

  findById(id: string) {
    return findKstOrThrow(id);
  },

  async create(
    input: {
      id: string;
      name: string;
      description?: string | null;
      backendUrl: string;
      websiteUrl?: string | null;
      iconUri?: string | null;
      status: KstStatus;
    },
    audit: { userId?: string | null; ipAddress?: string | null; userAgent?: string | null },
  ) {
    const kst = await prisma.kst.create({
      data: {
        id: input.id,
        name: input.name,
        description: input.description ?? null,
        backendUrl: input.backendUrl,
        websiteUrl: input.websiteUrl ?? null,
        iconUri: input.iconUri ?? null,
        status: input.status,
      },
      select: kstSelect(),
    });

    await auditService.create({
      ...audit,
      action: 'CREATE_KST',
      targetType: 'ksts',
      targetId: kst.id,
      kstId: kst.id,
      description: `KST ${kst.id} dibuat`,
    });

    return kst;
  },

  async update(
    id: string,
    input: {
      name?: string;
      description?: string | null;
      backendUrl?: string;
      websiteUrl?: string | null;
      iconUri?: string | null;
      status?: KstStatus;
    },
    audit: { userId?: string | null; ipAddress?: string | null; userAgent?: string | null },
  ) {
    await findKstOrThrow(id);
    const kst = await prisma.kst.update({
      where: { id },
      data: {
        ...(input.name ? { name: input.name } : {}),
        ...(input.description !== undefined ? { description: input.description } : {}),
        ...(input.backendUrl ? { backendUrl: input.backendUrl } : {}),
        ...(input.websiteUrl !== undefined ? { websiteUrl: input.websiteUrl } : {}),
        ...(input.iconUri !== undefined ? { iconUri: input.iconUri } : {}),
        ...(input.status ? { status: input.status } : {}),
      },
      select: kstSelect(),
    });

    await auditService.create({
      ...audit,
      action: 'UPDATE_KST',
      targetType: 'ksts',
      targetId: kst.id,
      kstId: kst.id,
      description: `KST ${kst.id} diperbarui`,
    });

    return kst;
  },

  async delete(id: string, audit: { userId?: string | null; ipAddress?: string | null; userAgent?: string | null }) {
    await findKstOrThrow(id);
    const kst = await prisma.kst.update({
      where: { id },
      data: { status: KstStatus.INACTIVE },
      select: kstSelect(),
    });

    await auditService.create({
      ...audit,
      action: 'DELETE_KST',
      targetType: 'ksts',
      targetId: kst.id,
      kstId: kst.id,
      description: `KST ${kst.id} dinonaktifkan`,
    });

    return kst;
  },
};
