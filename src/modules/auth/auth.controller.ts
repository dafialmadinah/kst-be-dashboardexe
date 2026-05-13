import { authService, REFRESH_TOKEN_COOKIE_NAME, refreshCookieOptions } from './auth.service';
import { successResponse } from '../../common/utils/response';
import { asyncHandler } from '../../common/utils/async-handler';

export const authController = {
  login: asyncHandler(async (req, res) => {
    const result = await authService.login(req.body, req);
    res.cookie(REFRESH_TOKEN_COOKIE_NAME, result.refreshToken, refreshCookieOptions());

    return successResponse(res, {
      accessToken: result.accessToken,
      expDate: result.expDate,
      user: result.user,
    });
  }),

  logout: asyncHandler(async (req, res) => {
    await authService.logout(req.cookies?.[REFRESH_TOKEN_COOKIE_NAME], req);
    res.clearCookie(REFRESH_TOKEN_COOKIE_NAME, refreshCookieOptions());
    return successResponse(res, { message: 'Logout berhasil' });
  }),

  refresh: asyncHandler(async (req, res) => {
    const result = await authService.refresh(req.cookies?.[REFRESH_TOKEN_COOKIE_NAME]);
    return successResponse(res, result);
  }),

  me: asyncHandler(async (req, res) => {
    const result = await authService.me(req.user!.sub);
    return successResponse(res, result);
  }),
};
