import { roleService } from './role.service';
import { successResponse } from '../../common/utils/response';
import { asyncHandler } from '../../common/utils/async-handler';

export const roleController = {
  list: asyncHandler(async (_req, res) => {
    return successResponse(res, roleService.list());
  }),
};
