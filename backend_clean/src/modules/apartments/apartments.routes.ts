import { Router } from 'express';
import { ApartmentsController } from './apartments.controller';
import { authenticate } from '../../middleware/auth';
import { authorize } from '../../middleware/authorize';
import { tenantGuard } from '../../middleware/tenantGuard';
import { validateBody } from '../../middleware/validate';
import { createApartmentSchema, updateApartmentSchema } from './apartments.schema';

const router = Router();

router.use(authenticate, tenantGuard, authorize('TENANT_ADMIN', 'COMMERCIAL'));

// Read access for both TENANT_ADMIN and COMMERCIAL
router.get('/', ApartmentsController.findAll);
router.get('/:id', ApartmentsController.findById);

// Write access for TENANT_ADMIN only
router.post('/', authorize('TENANT_ADMIN'), validateBody(createApartmentSchema), ApartmentsController.create);
router.patch('/:id', authorize('TENANT_ADMIN'), validateBody(updateApartmentSchema), ApartmentsController.update);
router.delete('/:id', authorize('TENANT_ADMIN'), ApartmentsController.delete);

export default router;
