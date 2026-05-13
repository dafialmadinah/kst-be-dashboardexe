import type { Response } from 'express';

export function successResponse(res: Response, data: unknown, statusCode = 200) {
  return res.status(statusCode).json({
    timestamp: new Date().toISOString(),
    response: data,
  });
}

export function errorResponse(res: Response, statusCode: number, message: string) {
  return res.status(statusCode).json({
    timestamp: new Date().toISOString(),
    response: null,
    error: {
      code: statusCode,
      message,
    },
  });
}
