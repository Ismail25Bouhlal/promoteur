import { Router } from 'express';
import { FournisseursController } from './fournisseurs.controller';
import { authenticate } from '../../middleware/auth';
import { authorize } from '../../middleware/authorize';
import { tenantGuard } from '../../middleware/tenantGuard';
import { validateBody } from '../../middleware/validate';
import { createFournisseurSchema, updateFournisseurSchema } from './fournisseurs.schema';

const router = Router();

router.use(authenticate, tenantGuard, authorize('TENANT_ADMIN', 'FINANCE'));

router.get('/', FournisseursController.findAll);
router.get('/list/all', FournisseursController.listAll);
router.get('/:id', FournisseursController.findById);
router.post('/', validateBody(createFournisseurSchema), FournisseursController.create);
router.patch('/:id', validateBody(updateFournisseurSchema), FournisseursController.update);
router.delete('/:id', FournisseursController.delete);

export default router;
