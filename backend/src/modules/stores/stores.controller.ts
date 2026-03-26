import { Request, Response, NextFunction } from 'express';
import { StoresService } from './stores.service';
import { sendSuccess, sendPaginated } from '../../utils/response';
import { requireTenantId } from '../../middleware/tenantGuard';

export class StoresController {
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
      const { stores, total } = await StoresService.findAll(
        tenantId,
        page,
        limit,
        search,
        projectId,
        status,
        role,
        userId
      );
      sendPaginated(res, stores, total, page, limit);
    } catch (error) {
      next(error);
    }
  }

  static async findById(req: Request, res: Response, next: NextFunction) {
    try {
      const tenantId = requireTenantId(req);
      const store = await StoresService.findById(req.params.id, tenantId);
      sendSuccess(res, store);
    } catch (error) {
      next(error);
    }
  }

  static async create(req: Request, res: Response, next: NextFunction) {
    try {
      const tenantId = requireTenantId(req);
      const store = await StoresService.create(req.body, tenantId);
      sendSuccess(res, store, 201);
    } catch (error) {
      next(error);
    }
  }

  static async update(req: Request, res: Response, next: NextFunction) {
    try {
      const tenantId = requireTenantId(req);
      const store = await StoresService.update(req.params.id, tenantId, req.body);
      sendSuccess(res, store);
    } catch (error) {
      next(error);
    }
  }

  static async delete(req: Request, res: Response, next: NextFunction) {
    try {
      const tenantId = requireTenantId(req);
      await StoresService.delete(req.params.id, tenantId);
      sendSuccess(res, { message: 'Store deleted successfully' });
    } catch (error) {
      next(error);
    }
  }
}
