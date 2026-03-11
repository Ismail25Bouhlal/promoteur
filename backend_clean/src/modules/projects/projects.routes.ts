import { Router } from 'express';
import { ProjectsController } from './projects.controller';
import { authenticate } from '../../middleware/auth';
import { authorize } from '../../middleware/authorize';
import { tenantGuard } from '../../middleware/tenantGuard';
import { validateBody } from '../../middleware/validate';
import { createProjectSchema, updateProjectSchema } from './projects.schema';

const router = Router();

router.use(authenticate, tenantGuard, authorize('TENANT_ADMIN', 'COMMERCIAL', 'FINANCE'));

router.get('/', ProjectsController.findAll);
router.get('/assignable-users', ProjectsController.getAssignableUsers);
router.get('/:id', ProjectsController.findById);
router.post('/', validateBody(createProjectSchema), ProjectsController.create);
router.patch('/:id', validateBody(updateProjectSchema), ProjectsController.update);
router.delete('/:id', ProjectsController.delete);

// Assignment routes (admin only)
router.post('/:id/assign', authorize('TENANT_ADMIN'), ProjectsController.assignUser);
router.delete('/:id/assign/:userId', authorize('TENANT_ADMIN'), ProjectsController.unassignUser);

export default router;
