import { Router } from 'express';
import { TenantsController } from './tenants.controller';
import { authenticate } from '../../middleware/auth';
import { authorize } from '../../middleware/authorize';
import { validateBody } from '../../middleware/validate';
import { createTenantSchema, updateTenantSchema } from './tenants.schema';

const router = Router();

// All tenant management routes are SUPER_ADMIN only
router.use(authenticate, authorize('SUPER_ADMIN'));

router.get('/', TenantsController.findAll);
router.get('/:id', TenantsController.findById);
router.post('/', validateBody(createTenantSchema), TenantsController.create);
router.patch('/:id', validateBody(updateTenantSchema), TenantsController.update);
router.delete('/:id', TenantsController.delete);

export default router;
