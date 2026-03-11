import { Router } from 'express';
import { DashboardController } from './dashboard.controller';
import { authenticate } from '../../middleware/auth';
import { authorize } from '../../middleware/authorize';
import { tenantGuard } from '../../middleware/tenantGuard';

const router = Router();

// Tenant dashboard - accessible by all tenant roles
router.get(
  '/tenant',
  authenticate,
  tenantGuard,
  authorize('TENANT_ADMIN', 'COMMERCIAL', 'FINANCE'),
  DashboardController.getTenantDashboard
);

// Super admin dashboard
router.get(
  '/admin',
  authenticate,
  authorize('SUPER_ADMIN'),
  DashboardController.getSuperAdminDashboard
);

export default router;
