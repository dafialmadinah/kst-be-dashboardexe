import { Router } from 'express';
import { authenticate } from './common/middlewares/auth.middleware';
import { authRoutes } from './modules/auth/auth.routes';
import { userRoutes } from './modules/users/user.routes';
import { roleRoutes } from './modules/roles/role.routes';
import { kstRoutes } from './modules/ksts/kst.routes';
import { dashboardRoutes } from './modules/dashboard/dashboard.routes';
import { masterDataRoutes } from './modules/master-data/master-data.routes';
import { auditRoutes } from './modules/audit/audit.routes';
import { gatewayRoutes } from './modules/gateway/gateway.routes';
import { gatewayController } from './modules/gateway/gateway.controller';

const router = Router();

router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/roles', roleRoutes);
router.use('/ksts', kstRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/master', masterDataRoutes);
router.use('/audit-logs', auditRoutes);
router.get('/contract', authenticate, gatewayController.getAllContracts);

// Route gateway dinamis wajib paling bawah agar tidak bentrok dengan route statis.
router.use('/', gatewayRoutes);

export { router };
