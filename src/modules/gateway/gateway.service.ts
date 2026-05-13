import type { Kst } from '@prisma/client';
import { KstStatus } from '@prisma/client';
import { prisma } from '../../config/database';
import { env } from '../../config/env';
import { KST_ID_PATTERN } from '../../common/constants/roles';
import { AppError } from '../../common/errors/AppError';
import { auditService } from '../audit/audit.service';

interface GatewayAuditContext {
  userId?: string | null;
  ipAddress?: string | null;
  userAgent?: string | null;
}

interface ProxyInput {
  kst: Kst;
  method: 'GET' | 'POST' | 'PUT' | 'PATCH';
  path: string;
  queryString?: string;
  body?: unknown;
  authorization?: string;
  audit: GatewayAuditContext;
}

interface StandardResponse {
  timestamp: string;
  response: unknown;
  error?: {
    code: number;
    message: string;
  };
}

function isStandardResponse(value: unknown): value is StandardResponse {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Record<string, unknown>;
  if (typeof candidate.timestamp !== 'string' || !('response' in candidate)) return false;

  if ('error' in candidate && candidate.error !== undefined && candidate.error !== null) {
    const error = candidate.error as Record<string, unknown>;
    return typeof error.code === 'number' && typeof error.message === 'string';
  }

  return true;
}

function normalizeBaseUrl(baseUrl: string) {
  return baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl;
}

function buildTargetUrl(kst: Kst, path: string, queryString?: string) {
  const target = `${normalizeBaseUrl(kst.backendUrl)}${path.startsWith('/') ? path : `/${path}`}`;
  return queryString ? `${target}?${queryString}` : target;
}

async function writeGatewayError(
  kst: Pick<Kst, 'id'> | { id: string },
  audit: GatewayAuditContext,
  description: string,
  metadata?: Record<string, unknown>,
) {
  await auditService.create({
    ...audit,
    action: 'GATEWAY_ERROR',
    targetType: 'gateway',
    targetId: kst.id,
    kstId: kst.id,
    description,
    metadata: metadata as any,
  });
}

async function fetchStandard(input: ProxyInput) {
  const targetUrl = buildTargetUrl(input.kst, input.path, input.queryString);
  const abortController = new AbortController();
  const timeout = setTimeout(() => abortController.abort(), env.GATEWAY_TIMEOUT_MS);

  try {
    const headers: Record<string, string> = {
      accept: 'application/json',
    };

    if (input.authorization) {
      headers.authorization = input.authorization;
    }

    const hasBody = ['POST', 'PUT', 'PATCH'].includes(input.method);
    if (hasBody) {
      headers['content-type'] = 'application/json';
    }

    const response = await fetch(targetUrl, {
      method: input.method,
      headers,
      body: hasBody ? JSON.stringify(input.body ?? {}) : undefined,
      signal: abortController.signal,
    });

    const raw = await response.text();
    let parsed: unknown = null;
    try {
      parsed = raw ? JSON.parse(raw) : null;
    } catch {
      parsed = null;
    }

    if (!isStandardResponse(parsed)) {
      await writeGatewayError(input.kst, input.audit, 'Response backend KST tidak sesuai format standar', {
        targetUrl,
        statusCode: response.status,
      });
      throw new AppError(502, 'Bad Gateway: response backend KST tidak sesuai format standar');
    }

    return {
      statusCode: response.status,
      body: parsed,
    };
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }

    const isTimeout = error instanceof Error && error.name === 'AbortError';
    const statusCode = isTimeout ? 504 : 503;
    const message = isTimeout ? 'Gateway Timeout: backend KST tidak merespons' : 'KST service unavailable';

    await writeGatewayError(input.kst, input.audit, message, {
      targetUrl,
      statusCode,
      error: error instanceof Error ? error.message : String(error),
    });

    throw new AppError(statusCode, message);
  } finally {
    clearTimeout(timeout);
  }
}

function contractSuccessItem(kst: Kst, body: StandardResponse) {
  const response = body.response;
  const responseObject = response && typeof response === 'object' && !Array.isArray(response) ? response : {};
  const contract = (responseObject as any).contract ?? (Array.isArray(response) ? response : []);

  return {
    kstIdentifier: kst.id,
    status: 'ok',
    ...responseObject,
    contract,
  };
}

export const gatewayService = {
  async getGatewayKst(kstId: string) {
    if (!KST_ID_PATTERN.test(kstId)) {
      throw new AppError(400, 'Format kstId tidak valid');
    }

    const kst = await prisma.kst.findUnique({ where: { id: kstId } });
    if (!kst) {
      throw new AppError(404, 'KST tidak ditemukan di registry');
    }

    if (kst.status !== KstStatus.ACTIVE) {
      throw new AppError(503, 'KST sedang inactive');
    }

    return kst;
  },

  async getAllContracts(authorization: string | undefined, audit: GatewayAuditContext) {
    const ksts = await prisma.kst.findMany({
      where: { status: KstStatus.ACTIVE },
      orderBy: { id: 'asc' },
    });

    return Promise.all(
      ksts.map(async (kst) => {
        try {
          const result = await fetchStandard({
            kst,
            method: 'GET',
            path: '/contract',
            authorization,
            audit,
          });

          if (result.statusCode >= 400) {
            const error = result.body.error ?? {
              code: result.statusCode,
              message: 'KST service error',
            };
            await writeGatewayError(kst, audit, 'Gagal mengambil contract KST', {
              statusCode: result.statusCode,
              error,
            });

            return {
              kstIdentifier: kst.id,
              status: 'error',
              contract: [],
              error,
            };
          }

          return contractSuccessItem(kst, result.body);
        } catch (error) {
          const statusCode = error instanceof AppError ? error.statusCode : 503;
          return {
            kstIdentifier: kst.id,
            status: 'error',
            contract: [],
            error: {
              code: statusCode,
              message: error instanceof Error ? error.message : 'KST service unavailable',
            },
          };
        }
      }),
    );
  },

  proxy(input: ProxyInput) {
    return fetchStandard(input);
  },
};
