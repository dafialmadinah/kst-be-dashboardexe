import { canReadKst, canWriteKst } from '../../common/middlewares/rbac.middleware';
import { AppError } from '../../common/errors/AppError';
import { asyncHandler } from '../../common/utils/async-handler';
import { successResponse } from '../../common/utils/response';
import { getAuditContext } from '../audit/audit.service';
import { gatewayService } from './gateway.service';

function getQueryString(originalUrl: string) {
  return originalUrl.includes('?') ? originalUrl.slice(originalUrl.indexOf('?') + 1) : undefined;
}

function wildcardPath(req: any) {
  return req.params[0] ? `/${req.params[0]}` : '';
}

function sendProxyResponse(res: any, result: { statusCode: number; body: unknown }) {
  return res.status(result.statusCode).json(result.body);
}

export const gatewayController = {
  getAllContracts: asyncHandler(async (req, res) => {
    const result = await gatewayService.getAllContracts(req.headers.authorization, getAuditContext(req));
    return successResponse(res, result);
  }),

  contract: asyncHandler(async (req, res) => {
    const kst = await gatewayService.getGatewayKst(req.params.kstId);
    const result = await gatewayService.proxy({
      kst,
      method: 'GET',
      path: '/contract',
      authorization: req.headers.authorization,
      audit: getAuditContext(req),
    });
    return sendProxyResponse(res, result);
  }),

  health: asyncHandler(async (req, res) => {
    const kst = await gatewayService.getGatewayKst(req.params.kstId);
    const result = await gatewayService.proxy({
      kst,
      method: 'GET',
      path: '/health',
      authorization: req.headers.authorization,
      audit: getAuditContext(req),
    });
    return sendProxyResponse(res, result);
  }),

  readData: asyncHandler(async (req, res) => {
    const kst = await gatewayService.getGatewayKst(req.params.kstId);
    if (!canReadKst(req, kst.id)) {
      throw new AppError(403, 'User tidak memiliki akses baca untuk KST ini');
    }

    const result = await gatewayService.proxy({
      kst,
      method: 'GET',
      path: `/data${wildcardPath(req)}`,
      queryString: getQueryString(req.originalUrl),
      authorization: req.headers.authorization,
      audit: getAuditContext(req),
    });
    return sendProxyResponse(res, result);
  }),

  writeData: asyncHandler(async (req, res) => {
    const kst = await gatewayService.getGatewayKst(req.params.kstId);
    if (!canWriteKst(req, kst.id)) {
      throw new AppError(403, 'User tidak memiliki akses tulis untuk KST ini');
    }

    const result = await gatewayService.proxy({
      kst,
      method: req.method as 'POST' | 'PUT' | 'PATCH',
      path: `/data${wildcardPath(req)}`,
      queryString: getQueryString(req.originalUrl),
      body: req.body,
      authorization: req.headers.authorization,
      audit: getAuditContext(req),
    });
    return sendProxyResponse(res, result);
  }),

  query: asyncHandler(async (req, res) => {
    const kst = await gatewayService.getGatewayKst(req.params.kstId);
    if (!canReadKst(req, kst.id)) {
      throw new AppError(403, 'User tidak memiliki akses query untuk KST ini');
    }

    const result = await gatewayService.proxy({
      kst,
      method: 'POST',
      path: '/query',
      body: req.body,
      authorization: req.headers.authorization,
      audit: getAuditContext(req),
    });
    return sendProxyResponse(res, result);
  }),
};
