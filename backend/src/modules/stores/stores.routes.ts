import { Router } from 'express';
import { StoresController } from './stores.controller';
import { authenticate } from '../../middleware/auth';
import { authorize } from '../../middleware/authorize';
import { tenantGuard } from '../../middleware/tenantGuard';
import { validateBody } from '../../middleware/validate';
import { createStoreSchema, updateStoreSchema } from './stores.schema';

const router = Router();

router.use(authenticate, tenantGuard, authorize('TENANT_ADMIN', 'COMMERCIAL'));

router.get('/', StoresController.findAll);
router.get('/:id', StoresController.findById);

router.post('/', authorize('TENANT_ADMIN'), validateBody(createStoreSchema), StoresController.create);
router.patch('/:id', authorize('TENANT_ADMIN'), validateBody(updateStoreSchema), StoresController.update);
router.delete('/:id', authorize('TENANT_ADMIN'), StoresController.delete);

export default router;
