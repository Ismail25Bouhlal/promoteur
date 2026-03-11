import { Request, Response, NextFunction } from 'express';
import { TenantsService } from './tenants.service';
import { sendSuccess, sendPaginated } from '../../utils/response';

export class TenantsController {
  static async findAll(req: Request, res: Response, next: NextFunction) {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;
      const search = req.query.search as string | undefined;
      const { tenants, total } = await TenantsService.findAll(page, limit, search);
      sendPaginated(res, tenants, total, page, limit);
    } catch (error) {
      next(error);
    }
  }

  static async findById(req: Request, res: Response, next: NextFunction) {
    try {
      const tenant = await TenantsService.findById(req.params.id);
      sendSuccess(res, tenant);
    } catch (error) {
      next(error);
    }
  }

  static async create(req: Request, res: Response, next: NextFunction) {
    try {
      const tenant = await TenantsService.create(req.body);
      sendSuccess(res, tenant, 201);
    } catch (error) {
      next(error);
    }
  }

  static async update(req: Request, res: Response, next: NextFunction) {
    try {
      const tenant = await TenantsService.update(req.params.id, req.body);
      sendSuccess(res, tenant);
    } catch (error) {
      next(error);
    }
  }

  static async delete(req: Request, res: Response, next: NextFunction) {
    try {
      await TenantsService.delete(req.params.id);
      sendSuccess(res, { message: 'Tenant deleted successfully' });
    } catch (error) {
      next(error);
    }
  }
}
