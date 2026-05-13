import { Router } from 'express';
import { authenticate } from '../../common/middlewares/auth.middleware';
import { validate } from '../../common/middlewares/validate.middleware';
import { gatewayController } from './gateway.controller';
import { gatewayKstParamSchema } from './gateway.schema';

const router = Router();

router.use(authenticate);
router.get('/:kstId/contract', validate({ params: gatewayKstParamSchema }), gatewayController.contract);
router.get('/:kstId/health', validate({ params: gatewayKstParamSchema }), gatewayController.health);
router.post('/:kstId/query', validate({ params: gatewayKstParamSchema }), gatewayController.query);
router.get('/:kstId/data/*', validate({ params: gatewayKstParamSchema }), gatewayController.readData);
router.put('/:kstId/data/*', validate({ params: gatewayKstParamSchema }), gatewayController.writeData);
router.post('/:kstId/data/*', validate({ params: gatewayKstParamSchema }), gatewayController.writeData);
router.patch('/:kstId/data/*', validate({ params: gatewayKstParamSchema }), gatewayController.writeData);

export { router as gatewayRoutes };
