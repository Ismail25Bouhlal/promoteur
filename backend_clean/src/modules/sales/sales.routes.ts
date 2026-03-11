import { Router } from 'express';
import { SalesController } from './sales.controller';
import { authenticate } from '../../middleware/auth';
import { authorize } from '../../middleware/authorize';
import { tenantGuard } from '../../middleware/tenantGuard';
import { validateBody } from '../../middleware/validate';
import { createSaleSchema, completeSaleSchema } from './sales.schema';

const router = Router();

router.use(authenticate, tenantGuard, authorize('TENANT_ADMIN', 'COMMERCIAL'));

router.get('/', SalesController.findAll);
router.get('/:id', SalesController.findById);
router.post('/', validateBody(createSaleSchema), SalesController.create);
router.patch('/:id/complete', validateBody(completeSaleSchema), SalesController.completeSale);
router.delete('/:id', SalesController.delete);

export default router;
