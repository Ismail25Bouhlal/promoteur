import { Request, Response, NextFunction } from 'express';
import { FournisseursService } from './fournisseurs.service';
import { sendSuccess, sendPaginated } from '../../utils/response';
import { requireTenantId } from '../../middleware/tenantGuard';

export class FournisseursController {
  static async findAll(req: Request, res: Response, next: NextFunction) {
    try {
      const tenantId = requireTenantId(req);
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;
      const search = req.query.search as string | undefined;
      const { fournisseurs, total } = await FournisseursService.findAll(tenantId, page, limit, search);
      sendPaginated(res, fournisseurs, total, page, limit);
    } catch (error) {
      next(error);
    }
  }

  static async findById(req: Request, res: Response, next: NextFunction) {
    try {
      const tenantId = requireTenantId(req);
      const fournisseur = await FournisseursService.findById(req.params.id, tenantId);
      sendSuccess(res, fournisseur);
    } catch (error) {
      next(error);
    }
  }

  static async create(req: Request, res: Response, next: NextFunction) {
    try {
      const tenantId = requireTenantId(req);
      const fournisseur = await FournisseursService.create(req.body, tenantId);
      sendSuccess(res, fournisseur, 201);
    } catch (error) {
      next(error);
    }
  }

  static async update(req: Request, res: Response, next: NextFunction) {
    try {
      const tenantId = requireTenantId(req);
      const fournisseur = await FournisseursService.update(req.params.id, tenantId, req.body);
      sendSuccess(res, fournisseur);
    } catch (error) {
      next(error);
    }
  }

  static async delete(req: Request, res: Response, next: NextFunction) {
    try {
      const tenantId = requireTenantId(req);
      await FournisseursService.delete(req.params.id, tenantId);
      sendSuccess(res, { message: 'Fournisseur deleted successfully' });
    } catch (error) {
      next(error);
    }
  }

  static async listAll(req: Request, res: Response, next: NextFunction) {
    try {
      const tenantId = requireTenantId(req);
      const fournisseurs = await FournisseursService.listAll(tenantId);
      sendSuccess(res, fournisseurs);
    } catch (error) {
      next(error);
    }
  }
}
