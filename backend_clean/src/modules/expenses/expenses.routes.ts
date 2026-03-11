import { Router } from 'express';
import { ExpensesController } from './expenses.controller';
import { authenticate } from '../../middleware/auth';
import { authorize } from '../../middleware/authorize';
import { tenantGuard } from '../../middleware/tenantGuard';
import { validateBody } from '../../middleware/validate';
import { createExpenseSchema, updateExpenseSchema } from './expenses.schema';

const router = Router();

router.use(authenticate, tenantGuard, authorize('TENANT_ADMIN', 'FINANCE'));

router.get('/', ExpensesController.findAll);
router.get('/:id', ExpensesController.findById);
router.post('/', validateBody(createExpenseSchema), ExpensesController.create);
router.patch('/:id', validateBody(updateExpenseSchema), ExpensesController.update);
router.delete('/:id', ExpensesController.delete);

export default router;
