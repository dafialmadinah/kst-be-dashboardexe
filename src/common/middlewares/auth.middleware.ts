import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../errors/AppError';
import { verifyAccessToken } from '../utils/jwt';

export function authenticate(req: Request, _res: Response, next: NextFunction) {
  const authorization = req.headers.authorization;

  if (!authorization?.startsWith('Bearer ')) {
    return next(new AppError(401, 'Authorization Bearer token wajib dikirim'));
  }

  const token = authorization.slice('Bearer '.length).trim();
  if (!token) {
    return next(new AppError(401, 'Token tidak boleh kosong'));
  }

  const payload = verifyAccessToken(token);
  req.user = payload;
  req.accessToken = token;
  return next();
}
