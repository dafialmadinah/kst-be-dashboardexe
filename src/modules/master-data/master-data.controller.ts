import { masterDataService, type MasterResource } from './master-data.service';
import { asyncHandler } from '../../common/utils/async-handler';
import { successResponse } from '../../common/utils/response';

export const masterDataController = {
  list: (resource: MasterResource) =>
    asyncHandler(async (req, res) => {
      const result = await masterDataService.list(resource, req.query as any, req);
      return successResponse(res, result);
    }),

  detail: (resource: MasterResource) =>
    asyncHandler(async (req, res) => {
      const result = await masterDataService.detail(resource, req.params.id, req);
      return successResponse(res, result);
    }),

  create: (resource: MasterResource) =>
    asyncHandler(async (req, res) => {
      const result = await masterDataService.create(resource, req.body, req);
      return successResponse(res, result, 201);
    }),

  update: (resource: MasterResource) =>
    asyncHandler(async (req, res) => {
      const result = await masterDataService.update(resource, req.params.id, req.body, req);
      return successResponse(res, result);
    }),

  delete: (resource: MasterResource) =>
    asyncHandler(async (req, res) => {
      const result = await masterDataService.delete(resource, req.params.id, req);
      return successResponse(res, result);
    }),
};
