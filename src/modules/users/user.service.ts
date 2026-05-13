import { GlobalRole, Prisma, UserStatus, type KstRole } from '@prisma/client';
import { prisma } from '../../config/database';
import { AppError } from '../../common/errors/AppError';
import { hashPassword } from '../../common/utils/password';
import { sanitizeUser } from '../../common/utils/user';
import { auditService } from '../audit/audit.service';

const userInclude = {
  kstRoles: {
    select: {
      kstId: true,
      role: true,
    },
  },
} satisfies Prisma.UserInclude;

type RoleInput = Record<string, KstRole[]>;

async function ensureKstsExist(roles: RoleInput) {
  const kstIds = Object.keys(roles);
  if (kstIds.length === 0) return;

  const total = await prisma.kst.count({
    where: {
      id: { in: kstIds },
    },
  });

  if (total !== kstIds.length) {
    throw new AppError(400, 'Salah satu kstId pada roles tidak ditemukan');
  }
}

function flattenRoles(userId: string, roles: RoleInput) {
  return Object.entries(roles).flatMap(([kstId, kstRoles]) =>
    kstRoles.map((role) => ({
      userId,
      kstId,
      role,
    })),
  );
}

async function findUserOrThrow(id: string) {
  const user = await prisma.user.findUnique({
    where: { id },
    include: userInclude,
  });

  if (!user) {
    throw new AppError(404, 'User tidak ditemukan');
  }

  return user;
}

export const userService = {
  async list(query: { page: number; limit: number; search?: string }) {
    const where: Prisma.UserWhereInput = query.search
      ? {
          OR: [
            { username: { contains: query.search, mode: 'insensitive' } },
            { name: { contains: query.search, mode: 'insensitive' } },
            { email: { contains: query.search, mode: 'insensitive' } },
          ],
        }
      : {};

    const [items, total] = await prisma.$transaction([
      prisma.user.findMany({
        where,
        include: userInclude,
        orderBy: { createdAt: 'desc' },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      prisma.user.count({ where }),
    ]);

    return {
      items: items.map(sanitizeUser),
      page: query.page,
      limit: query.limit,
      total,
      hasNext: query.page * query.limit < total,
    };
  },

  async findById(id: string) {
    return sanitizeUser(await findUserOrThrow(id));
  },

  async create(
    input: {
      username: string;
      email?: string | null;
      password: string;
      name: string;
      pictureUri?: string | null;
      globalRole: GlobalRole;
      roles: RoleInput;
    },
    audit: { userId?: string | null; ipAddress?: string | null; userAgent?: string | null },
  ) {
    await ensureKstsExist(input.roles);

    const created = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          username: input.username,
          email: input.email ?? null,
          passwordHash: await hashPassword(input.password),
          name: input.name,
          pictureUri: input.pictureUri ?? null,
          globalRole: input.globalRole,
        },
      });

      const roles = flattenRoles(user.id, input.roles);
      if (roles.length > 0) {
        await tx.userKstRole.createMany({ data: roles });
      }

      return tx.user.findUniqueOrThrow({
        where: { id: user.id },
        include: userInclude,
      });
    });

    await auditService.create({
      ...audit,
      action: 'CREATE_USER',
      targetType: 'users',
      targetId: created.id,
      description: `User ${created.username} dibuat`,
    });

    return sanitizeUser(created);
  },

  async update(
    id: string,
    input: {
      email?: string | null;
      password?: string;
      name?: string;
      pictureUri?: string | null;
      globalRole?: GlobalRole;
      status?: UserStatus;
      roles?: RoleInput;
    },
    audit: { userId?: string | null; ipAddress?: string | null; userAgent?: string | null },
  ) {
    await findUserOrThrow(id);
    if (input.roles) await ensureKstsExist(input.roles);

    const updated = await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id },
        data: {
          ...(input.email !== undefined ? { email: input.email } : {}),
          ...(input.password ? { passwordHash: await hashPassword(input.password) } : {}),
          ...(input.name ? { name: input.name } : {}),
          ...(input.pictureUri !== undefined ? { pictureUri: input.pictureUri } : {}),
          ...(input.globalRole ? { globalRole: input.globalRole } : {}),
          ...(input.status ? { status: input.status } : {}),
        },
      });

      if (input.roles !== undefined) {
        await tx.userKstRole.deleteMany({ where: { userId: id } });
        const roles = flattenRoles(id, input.roles);
        if (roles.length > 0) {
          await tx.userKstRole.createMany({ data: roles });
        }
      }

      return tx.user.findUniqueOrThrow({
        where: { id },
        include: userInclude,
      });
    });

    await auditService.create({
      ...audit,
      action: 'UPDATE_USER',
      targetType: 'users',
      targetId: id,
      description: `User ${updated.username} diperbarui`,
    });

    return sanitizeUser(updated);
  },

  async delete(id: string, currentUserId: string, audit: { userId?: string | null; ipAddress?: string | null; userAgent?: string | null }) {
    if (id === currentUserId) {
      throw new AppError(400, 'Super admin tidak boleh menghapus dirinya sendiri');
    }

    const user = await findUserOrThrow(id);
    const updated = await prisma.user.update({
      where: { id },
      data: { status: UserStatus.INACTIVE },
      include: userInclude,
    });

    await auditService.create({
      ...audit,
      action: 'DELETE_USER',
      targetType: 'users',
      targetId: id,
      description: `User ${user.username} dinonaktifkan`,
    });

    return sanitizeUser(updated);
  },
};
