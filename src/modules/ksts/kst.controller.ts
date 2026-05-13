import { getAuditContext } from '../audit/audit.service';
import { kstService } from './kst.service';
import { successResponse } from '../../common/utils/response';
import { asyncHandler } from '../../common/utils/async-handler';

export const kstController = {
  list: asyncHandler(async (req, res) => {
    const result = await kstService.list(req.query as any);
    return successResponse(res, result);
  }),

  detail: asyncHandler(async (req, res) => {
    const result = await kstService.findById(req.params.id);
    return successResponse(res, result);
  }),

  create: asyncHandler(async (req, res) => {
    const result = await kstService.create(req.body, getAuditContext(req));
    return successResponse(res, result, 201);
  }),

  update: asyncHandler(async (req, res) => {
    const result = await kstService.update(req.params.id, req.body, getAuditContext(req));
    return successResponse(res, result);
  }),

  delete: asyncHandler(async (req, res) => {
    const result = await kstService.delete(req.params.id, getAuditContext(req));
    return successResponse(res, result);
  }),
};
