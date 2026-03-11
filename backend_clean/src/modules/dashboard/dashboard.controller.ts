import { Request, Response, NextFunction } from 'express';
import { DashboardService } from './dashboard.service';
import { sendSuccess } from '../../utils/response';
import { requireTenantId } from '../../middleware/tenantGuard';

export class DashboardController {
  static async getTenantDashboard(req: Request, res: Response, next: NextFunction) {
    try {
      const tenantId = requireTenantId(req);
      const projectId = req.query.projectId as string | undefined;
      const data = await DashboardService.getTenantDashboard(tenantId, projectId);
      sendSuccess(res, data);
    } catch (error) {
      next(error);
    }
  }

  static async getSuperAdminDashboard(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await DashboardService.getSuperAdminDashboard();
      sendSuccess(res, data);
    } catch (error) {
      next(error);
    }
  }
}
