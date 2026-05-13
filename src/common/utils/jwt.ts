import crypto from 'crypto';
import jwt, { type JwtPayload, type SignOptions } from 'jsonwebtoken';
import { GlobalRole, KstRole } from '@prisma/client';
import { env } from '../../config/env';
import { AppError } from '../errors/AppError';

export const JWT_ISSUER = 'kst-core-system';
export const JWT_AUDIENCE = 'kst-dashboard';

export type RoleMap = Record<string, KstRole[]>;

export interface AccessTokenPayload extends JwtPayload {
  sub: string;
  username: string;
  name: string;
  globalRole: GlobalRole;
  roles: RoleMap;
}

export interface TokenUser {
  id: string;
  username: string;
  name: string;
  globalRole: GlobalRole;
  roles: RoleMap;
}

function parseDurationMs(duration: string) {
  const match = /^(\d+)([smhd])$/.exec(duration);
  if (!match) {
    throw new Error(`Format durasi tidak valid: ${duration}`);
  }

  const value = Number(match[1]);
  const unit = match[2];
  const multipliers: Record<string, number> = {
    s: 1000,
    m: 60 * 1000,
    h: 60 * 60 * 1000,
    d: 24 * 60 * 60 * 1000,
  };

  return value * multipliers[unit];
}

function signToken(payload: object, secret: string, expiresIn: string) {
  const options: SignOptions = {
    expiresIn: expiresIn as any,
    issuer: JWT_ISSUER,
    audience: JWT_AUDIENCE,
  };

  return jwt.sign(payload, secret, options);
}

export function generateAccessToken(user: TokenUser) {
  const token = signToken(
    {
      sub: user.id,
      username: user.username,
      name: user.name,
      globalRole: user.globalRole,
      roles: user.roles,
    },
    env.JWT_ACCESS_SECRET,
    env.JWT_ACCESS_EXPIRES_IN,
  );

  const decoded = jwt.decode(token) as AccessTokenPayload;
  return {
    token,
    expDate: decoded.exp ?? Math.floor((Date.now() + parseDurationMs(env.JWT_ACCESS_EXPIRES_IN)) / 1000),
  };
}

export function verifyAccessToken(token: string) {
  try {
    return jwt.verify(token, env.JWT_ACCESS_SECRET, {
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
    }) as AccessTokenPayload;
  } catch {
    throw new AppError(401, 'Token tidak valid atau sudah kedaluwarsa');
  }
}

export function generateRefreshToken(userId: string) {
  const token = signToken({ sub: userId, type: 'refresh' }, env.JWT_REFRESH_SECRET, env.JWT_REFRESH_EXPIRES_IN);
  return {
    token,
    expiresAt: new Date(Date.now() + parseDurationMs(env.JWT_REFRESH_EXPIRES_IN)),
  };
}

export function verifyRefreshToken(token: string) {
  try {
    const decoded = jwt.verify(token, env.JWT_REFRESH_SECRET, {
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
    }) as JwtPayload & { sub: string; type?: string };

    if (decoded.type !== 'refresh' || !decoded.sub) {
      throw new AppError(401, 'Refresh token tidak valid');
    }

    return decoded;
  } catch {
    throw new AppError(401, 'Refresh token tidak valid atau sudah kedaluwarsa');
  }
}

export function hashToken(token: string) {
  return crypto.createHash('sha256').update(token).digest('hex');
}
