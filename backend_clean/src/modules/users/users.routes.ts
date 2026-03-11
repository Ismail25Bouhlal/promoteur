import { Router } from 'express';
import { UsersController } from './users.controller';
import { authenticate } from '../../middleware/auth';
import { authorize } from '../../middleware/authorize';
import { tenantGuard } from '../../middleware/tenantGuard';
import { validateBody } from '../../middleware/validate';
import { createUserSchema, updateUserSchema } from './users.schema';

const router = Router();

// Only TENANT_ADMIN can manage users within their tenant
router.use(authenticate, tenantGuard, authorize('TENANT_ADMIN'));

router.get('/', UsersController.findAll);
router.get('/:id', UsersController.findById);
router.post('/', validateBody(createUserSchema), UsersController.create);
router.patch('/:id', validateBody(updateUserSchema), UsersController.update);
router.delete('/:id', UsersController.delete);

export default router;
