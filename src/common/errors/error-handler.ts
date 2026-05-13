import type { NextFunction, Request, Response } from 'express';
import { Prisma } from '@prisma/client';
import { logger } from '../../config/logger';
import { errorResponse } from '../utils/response';
import { AppError } from './AppError';

export function errorHandler(error: unknown, _req: Request, res: Response, _next: NextFunction) {
  void _next;

  if (error instanceof AppError) {
    return errorResponse(res, error.statusCode, error.message);
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === 'P2002') {
      return errorResponse(res, 409, 'Data dengan nilai unik tersebut sudah ada');
    }

    if (error.code === 'P2025') {
      return errorResponse(res, 404, 'Data tidak ditemukan');
    }
  }

  logger.error({ error }, 'Unhandled error');
  return errorResponse(res, 500, 'Internal Server Error');
}
