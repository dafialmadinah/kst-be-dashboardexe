import { Router } from 'express';
import { authenticate } from '../../common/middlewares/auth.middleware';
import { validate } from '../../common/middlewares/validate.middleware';
import { masterDataController } from './master-data.controller';
import {
  createPartnerSchema,
  createProductSchema,
  createProjectSchema,
  createResearchOutputSchema,
  createSustainabilityIndicatorSchema,
  masterIdParamSchema,
  masterListQuerySchema,
  updatePartnerSchema,
  updateProductSchema,
  updateProjectSchema,
  updateResearchOutputSchema,
  updateSustainabilityIndicatorSchema,
} from './master-data.schema';

const router = Router();

router.use(authenticate);

router.get('/projects', validate({ query: masterListQuerySchema }), masterDataController.list('projects'));
router.post('/projects', validate({ body: createProjectSchema }), masterDataController.create('projects'));
router.get('/projects/:id', validate({ params: masterIdParamSchema }), masterDataController.detail('projects'));
router.put(
  '/projects/:id',
  validate({ params: masterIdParamSchema, body: updateProjectSchema }),
  masterDataController.update('projects'),
);
router.delete('/projects/:id', validate({ params: masterIdParamSchema }), masterDataController.delete('projects'));

router.get('/partners', validate({ query: masterListQuerySchema }), masterDataController.list('partners'));
router.post('/partners', validate({ body: createPartnerSchema }), masterDataController.create('partners'));
router.get('/partners/:id', validate({ params: masterIdParamSchema }), masterDataController.detail('partners'));
router.put(
  '/partners/:id',
  validate({ params: masterIdParamSchema, body: updatePartnerSchema }),
  masterDataController.update('partners'),
);
router.delete('/partners/:id', validate({ params: masterIdParamSchema }), masterDataController.delete('partners'));

router.get('/products', validate({ query: masterListQuerySchema }), masterDataController.list('products'));
router.post('/products', validate({ body: createProductSchema }), masterDataController.create('products'));
router.get('/products/:id', validate({ params: masterIdParamSchema }), masterDataController.detail('products'));
router.put(
  '/products/:id',
  validate({ params: masterIdParamSchema, body: updateProductSchema }),
  masterDataController.update('products'),
);
router.delete('/products/:id', validate({ params: masterIdParamSchema }), masterDataController.delete('products'));

router.get(
  '/research-outputs',
  validate({ query: masterListQuerySchema }),
  masterDataController.list('research-outputs'),
);
router.post(
  '/research-outputs',
  validate({ body: createResearchOutputSchema }),
  masterDataController.create('research-outputs'),
);
router.get(
  '/research-outputs/:id',
  validate({ params: masterIdParamSchema }),
  masterDataController.detail('research-outputs'),
);
router.put(
  '/research-outputs/:id',
  validate({ params: masterIdParamSchema, body: updateResearchOutputSchema }),
  masterDataController.update('research-outputs'),
);
router.delete(
  '/research-outputs/:id',
  validate({ params: masterIdParamSchema }),
  masterDataController.delete('research-outputs'),
);

router.get(
  '/sustainability-indicators',
  validate({ query: masterListQuerySchema }),
  masterDataController.list('sustainability-indicators'),
);
router.post(
  '/sustainability-indicators',
  validate({ body: createSustainabilityIndicatorSchema }),
  masterDataController.create('sustainability-indicators'),
);
router.get(
  '/sustainability-indicators/:id',
  validate({ params: masterIdParamSchema }),
  masterDataController.detail('sustainability-indicators'),
);
router.put(
  '/sustainability-indicators/:id',
  validate({ params: masterIdParamSchema, body: updateSustainabilityIndicatorSchema }),
  masterDataController.update('sustainability-indicators'),
);
router.delete(
  '/sustainability-indicators/:id',
  validate({ params: masterIdParamSchema }),
  masterDataController.delete('sustainability-indicators'),
);

export { router as masterDataRoutes };
