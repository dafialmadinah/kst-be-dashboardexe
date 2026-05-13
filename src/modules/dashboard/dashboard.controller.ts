import { dashboardService } from './dashboard.service';
import { successResponse } from '../../common/utils/response';
import { asyncHandler } from '../../common/utils/async-handler';

export const dashboardController = {
  summary: asyncHandler(async (req, res) => {
    const result = await dashboardService.summary(req);
    return successResponse(res, result);
  }),

  kpi: asyncHandler(async (req, res) => {
    const result = await dashboardService.kpi(req);
    return successResponse(res, result);
  }),

  trends: asyncHandler(async (req, res) => {
    const year = Number(req.query.year ?? new Date().getFullYear());
    const result = await dashboardService.trends(req, year);
    return successResponse(res, result);
  }),
};
