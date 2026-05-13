import type { CookieOptions, Request } from 'express';
import { UserStatus } from '@prisma/client';
import { prisma } from '../../config/database';
import { env } from '../../config/env';
import { AppError } from '../../common/errors/AppError';
import { generateAccessToken, generateRefreshToken, hashToken, verifyRefreshToken } from '../../common/utils/jwt';
import { verifyPassword } from '../../common/utils/password';
import { sanitizeUser } from '../../common/utils/user';
import { auditService, getAuditContext } from '../audit/audit.service';

export const REFRESH_TOKEN_COOKIE_NAME = 'refresh_token';

export function refreshCookieOptions(): CookieOptions {
  return {
    httpOnly: true,
    secure: env.COOKIE_SECURE,
    sameSite: env.COOKIE_SAME_SITE,
    path: '/auth',
  };
}

async function findUserForToken(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { kstRoles: { select: { kstId: true, role: true } } },
  });

  if (!user || user.status !== UserStatus.ACTIVE) {
    throw new AppError(401, 'User tidak aktif atau tidak ditemukan');
  }

  return user;
}

function buildLoginResponse(user: Awaited<ReturnType<typeof findUserForToken>>) {
  const safeUser = sanitizeUser(user);
  const { token, expDate } = generateAccessToken({
    id: safeUser.id,
    username: safeUser.username,
    name: safeUser.name,
    globalRole: safeUser.globalRole,
    roles: safeUser.roles,
  });

  return {
    accessToken: token,
    expDate,
    user: safeUser,
  };
}

export const authService = {
  async login(input: { username: string; password: string }, req: Request) {
    const auditContext = getAuditContext(req);
    const user = await prisma.user.findUnique({
      where: { username: input.username },
      include: { kstRoles: { select: { kstId: true, role: true } } },
    });

    const passwordValid = user ? await verifyPassword(input.password, user.passwordHash) : false;

    if (!user || !passwordValid) {
      await auditService.create({
        ...auditContext,
        action: 'LOGIN_FAILED',
        targetType: 'users',
        targetId: user?.id ?? null,
        description: `Login gagal untuk username ${input.username}`,
      });
      throw new AppError(401, 'Username atau password salah');
    }

    if (user.status !== UserStatus.ACTIVE) {
      await auditService.create({
        ...auditContext,
        userId: user.id,
        action: 'LOGIN_FAILED',
        targetType: 'users',
        targetId: user.id,
        description: 'Login gagal karena user inactive',
      });
      throw new AppError(403, 'User tidak aktif');
    }

    const refreshToken = generateRefreshToken(user.id);
    await prisma.refreshToken.create({
      data: {
        userId: user.id,
        tokenHash: hashToken(refreshToken.token),
        expiresAt: refreshToken.expiresAt,
      },
    });

    await auditService.create({
      ...auditContext,
      userId: user.id,
      action: 'LOGIN_SUCCESS',
      targetType: 'users',
      targetId: user.id,
      description: 'Login berhasil',
    });

    return {
      ...buildLoginResponse(user),
      refreshToken: refreshToken.token,
    };
  },

  async logout(refreshToken: string | undefined, req: Request) {
    if (refreshToken) {
      await prisma.refreshToken.updateMany({
        where: {
          tokenHash: hashToken(refreshToken),
          ...(req.user?.sub ? { userId: req.user.sub } : {}),
          revokedAt: null,
        },
        data: { revokedAt: new Date() },
      });
    }

    await auditService.create({
      ...getAuditContext(req),
      action: 'LOGOUT',
      targetType: 'users',
      targetId: req.user?.sub ?? null,
      description: 'Logout berhasil',
    });
  },

  async refresh(refreshToken: string | undefined) {
    if (!refreshToken) {
      throw new AppError(401, 'Refresh token wajib dikirim');
    }

    const decoded = verifyRefreshToken(refreshToken);
    const storedToken = await prisma.refreshToken.findFirst({
      where: {
        userId: decoded.sub,
        tokenHash: hashToken(refreshToken),
        revokedAt: null,
        expiresAt: { gt: new Date() },
      },
    });

    if (!storedToken) {
      throw new AppError(401, 'Refresh token tidak valid');
    }

    const user = await findUserForToken(decoded.sub);
    return buildLoginResponse(user);
  },

  async me(userId: string) {
    const user = await findUserForToken(userId);
    return sanitizeUser(user);
  },
};
