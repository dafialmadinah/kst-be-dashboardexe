import { auditService } from './audit.service';
import { successResponse } from '../../common/utils/response';
import { asyncHandler } from '../../common/utils/async-handler';

export const auditController = {
  list: asyncHandler(async (req, res) => {
    const result = await auditService.list(req.query as any);
    return successResponse(res, result);
  }),

  detail: asyncHandler(async (req, res) => {
    const result = await auditService.findById(req.params.id);
    return successResponse(res, result);
  }),
};
