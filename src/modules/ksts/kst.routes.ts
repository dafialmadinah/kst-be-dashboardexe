import { Router } from 'express';
import { authenticate } from '../../common/middlewares/auth.middleware';
import { requireSuperAdmin } from '../../common/middlewares/rbac.middleware';
import { validate } from '../../common/middlewares/validate.middleware';
import { kstController } from './kst.controller';
import { createKstSchema, kstIdParamSchema, kstListQuerySchema, updateKstSchema } from './kst.schema';

const router = Router();

router.use(authenticate);
router.get('/', validate({ query: kstListQuerySchema }), kstController.list);
router.post('/', requireSuperAdmin, validate({ body: createKstSchema }), kstController.create);
router.get('/:id', validate({ params: kstIdParamSchema }), kstController.detail);
router.put('/:id', requireSuperAdmin, validate({ params: kstIdParamSchema, body: updateKstSchema }), kstController.update);
router.delete('/:id', requireSuperAdmin, validate({ params: kstIdParamSchema }), kstController.delete);

export { router as kstRoutes };
