import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import swaggerUi from 'swagger-ui-express';
import { env } from './config/env';
import { swaggerSpec } from './config/swagger';
import { AppError } from './common/errors/AppError';
import { errorHandler } from './common/errors/error-handler';
import { notFound } from './common/middlewares/not-found.middleware';
import { requestLogger } from './common/middlewares/request-logger.middleware';
import { successResponse, errorResponse } from './common/utils/response';
import { router } from './routes';

export const app = express();

app.set('trust proxy', 1);
app.use(helmet());
app.use(
  cors({
    credentials: true,
    origin(origin, callback) {
      if (!origin || env.CORS_ORIGINS.includes(origin)) {
        return callback(null, true);
      }

      return callback(new AppError(403, 'Origin tidak diizinkan oleh CORS'));
    },
  }),
);
app.use(
  rateLimit({
    windowMs: env.RATE_LIMIT_WINDOW_MS,
    limit: env.RATE_LIMIT_MAX,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (_req, res) => errorResponse(res, 429, 'Terlalu banyak request'),
  }),
);
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(requestLogger);

app.use('/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
app.get('/health', (_req, res) => successResponse(res, { status: 'ok' }));
app.use(router);
app.use(notFound);
app.use(errorHandler);
