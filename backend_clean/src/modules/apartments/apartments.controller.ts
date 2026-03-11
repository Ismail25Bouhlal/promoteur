import { Request, Response, NextFunction } from 'express';
import { ApartmentsService } from './apartments.service';
import { sendSuccess, sendPaginated } from '../../utils/response';
import { requireTenantId } from '../../middleware/tenantGuard';

export class ApartmentsController {
  static async findAll(req: Request, res: Response, next: NextFunction) {
    try {
      const tenantId = requireTenantId(req);
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;
      const search = req.query.search as string | undefined;
      const projectId = req.query.projectId as string | undefined;
      const status = req.query.status as string | undefined;
      const role = req.user?.role;
      const userId = req.user?.userId;
      const { apartments, total } = await ApartmentsService.findAll(
        tenantId, page, limit, search, projectId, status, role, userId
      );
      sendPaginated(res, apartments, total, page, limit);
    } catch (error) {
      next(error);
    }
  }

  static async findById(req: Request, res: Response, next: NextFunction) {
    try {
      const tenantId = requireTenantId(req);
      const apartment = await ApartmentsService.findById(req.params.id, tenantId);
      sendSuccess(res, apartment);
    } catch (error) {
      next(error);
    }
  }

  static async create(req: Request, res: Response, next: NextFunction) {
    try {
      const tenantId = requireTenantId(req);
      const apartment = await ApartmentsService.create(req.body, tenantId);
      sendSuccess(res, apartment, 201);
    } catch (error) {
      next(error);
    }
  }

  static async update(req: Request, res: Response, next: NextFunction) {
    try {
      const tenantId = requireTenantId(req);
      const apartment = await ApartmentsService.update(req.params.id, tenantId, req.body);
      sendSuccess(res, apartment);
    } catch (error) {
      next(error);
    }
  }

  static async delete(req: Request, res: Response, next: NextFunction) {
    try {
      const tenantId = requireTenantId(req);
      await ApartmentsService.delete(req.params.id, tenantId);
      sendSuccess(res, { message: 'Apartment deleted successfully' });
    } catch (error) {
      next(error);
    }
  }
}
