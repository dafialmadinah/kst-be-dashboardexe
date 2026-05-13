import { Router } from 'express';
import { authenticate } from '../../common/middlewares/auth.middleware';
import { requireSuperAdmin } from '../../common/middlewares/rbac.middleware';
import { validate } from '../../common/middlewares/validate.middleware';
import { userController } from './user.controller';
import { createUserSchema, updateUserSchema, userIdParamSchema, userListQuerySchema } from './user.schema';

const router = Router();

router.use(authenticate, requireSuperAdmin);
router.get('/', validate({ query: userListQuerySchema }), userController.list);
router.post('/', validate({ body: createUserSchema }), userController.create);
router.get('/:id', validate({ params: userIdParamSchema }), userController.detail);
router.put('/:id', validate({ params: userIdParamSchema, body: updateUserSchema }), userController.update);
router.delete('/:id', validate({ params: userIdParamSchema }), userController.delete);

export { router as userRoutes };
