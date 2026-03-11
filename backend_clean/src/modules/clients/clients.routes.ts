import { Router } from 'express';
import { ClientsController } from './clients.controller';
import { authenticate } from '../../middleware/auth';
import { authorize } from '../../middleware/authorize';
import { tenantGuard } from '../../middleware/tenantGuard';
import { validateBody } from '../../middleware/validate';
import { createClientSchema, updateClientSchema } from './clients.schema';

const router = Router();

router.use(authenticate, tenantGuard, authorize('TENANT_ADMIN', 'COMMERCIAL'));

router.get('/', ClientsController.findAll);
router.get('/:id', ClientsController.findById);
router.post('/', validateBody(createClientSchema), ClientsController.create);
router.patch('/:id', validateBody(updateClientSchema), ClientsController.update);
router.delete('/:id', ClientsController.delete);

export default router;
