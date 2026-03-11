import { Request, Response, NextFunction } from 'express';
import { ExpensesService } from './expenses.service';
import { sendSuccess, sendPaginated } from '../../utils/response';
import { requireTenantId } from '../../middleware/tenantGuard';
import { NotificationsService } from '../notifications/notifications.service';

export class ExpensesController {
  static async findAll(req: Request, res: Response, next: NextFunction) {
    try {
      const tenantId = requireTenantId(req);
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;
      const search = req.query.search as string | undefined;
      const projectId = req.query.projectId as string | undefined;
      const category = req.query.category as string | undefined;
      const { expenses, total } = await ExpensesService.findAll(
        tenantId, page, limit, search, projectId, category
      );
      sendPaginated(res, expenses, total, page, limit);
    } catch (error) {
      next(error);
    }
  }

  static async findById(req: Request, res: Response, next: NextFunction) {
    try {
      const tenantId = requireTenantId(req);
      const expense = await ExpensesService.findById(req.params.id, tenantId);
      sendSuccess(res, expense);
    } catch (error) {
      next(error);
    }
  }

  static async create(req: Request, res: Response, next: NextFunction) {
    try {
      const tenantId = requireTenantId(req);
      const expense = await ExpensesService.create(req.body, tenantId);

      // Notify commercials & admins about new expense
      const userName = req.user!.email;
      const projectName = expense.project?.name || '';
      NotificationsService.notifyCommercials(tenantId, req.user!.userId, {
        type: 'EXPENSE_ADDED',
        title: 'Nouvelle dépense',
        message: `${userName} a ajouté une dépense de ${expense.amount.toLocaleString()} DH pour le projet ${projectName}`,
        metadata: JSON.stringify({ expenseId: expense.id }),
      }).catch(() => {});

      sendSuccess(res, expense, 201);
    } catch (error) {
      next(error);
    }
  }

  static async update(req: Request, res: Response, next: NextFunction) {
    try {
      const tenantId = requireTenantId(req);
      const expense = await ExpensesService.update(req.params.id, tenantId, req.body);
      sendSuccess(res, expense);
    } catch (error) {
      next(error);
    }
  }

  static async delete(req: Request, res: Response, next: NextFunction) {
    try {
      const tenantId = requireTenantId(req);
      await ExpensesService.delete(req.params.id, tenantId);
      sendSuccess(res, { message: 'Expense deleted successfully' });
    } catch (error) {
      next(error);
    }
  }
}
