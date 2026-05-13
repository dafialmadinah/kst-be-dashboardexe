import type { NextFunction, Request, Response } from 'express';
import type { AnyZodObject, ZodError, ZodTypeAny } from 'zod';
import { AppError } from '../errors/AppError';

interface ValidationSchemas {
  body?: AnyZodObject | ZodTypeAny;
  params?: AnyZodObject | ZodTypeAny;
  query?: AnyZodObject | ZodTypeAny;
}

function formatZodError(error: ZodError) {
  return error.issues
    .map((issue) => {
      const path = issue.path.join('.');
      return path ? `${path}: ${issue.message}` : issue.message;
    })
    .join('; ');
}

export function validate(schemas: ValidationSchemas) {
  return (req: Request, _res: Response, next: NextFunction) => {
    try {
      if (schemas.body) req.body = schemas.body.parse(req.body);
      if (schemas.params) req.params = schemas.params.parse(req.params);
      if (schemas.query) req.query = schemas.query.parse(req.query);
      return next();
    } catch (error) {
      if (error instanceof Error && 'issues' in error) {
        return next(new AppError(400, formatZodError(error as ZodError)));
      }

      return next(error);
    }
  };
}
