import { getAuditContext } from '../audit/audit.service';
import { userService } from './user.service';
import { successResponse } from '../../common/utils/response';
import { asyncHandler } from '../../common/utils/async-handler';

export const userController = {
  list: asyncHandler(async (req, res) => {
    const result = await userService.list(req.query as any);
    return successResponse(res, result);
  }),

  detail: asyncHandler(async (req, res) => {
    const result = await userService.findById(req.params.id);
    return successResponse(res, result);
  }),

  create: asyncHandler(async (req, res) => {
    const result = await userService.create(req.body, getAuditContext(req));
    return successResponse(res, result, 201);
  }),

  update: asyncHandler(async (req, res) => {
    const result = await userService.update(req.params.id, req.body, getAuditContext(req));
    return successResponse(res, result);
  }),

  delete: asyncHandler(async (req, res) => {
    const result = await userService.delete(req.params.id, req.user!.sub, getAuditContext(req));
    return successResponse(res, result);
  }),
};
