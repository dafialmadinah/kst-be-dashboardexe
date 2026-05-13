import { Router } from 'express';
import { authenticate } from '../../common/middlewares/auth.middleware';
import { roleController } from './role.controller';

const router = Router();

router.get('/', authenticate, roleController.list);

export { router as roleRoutes };
