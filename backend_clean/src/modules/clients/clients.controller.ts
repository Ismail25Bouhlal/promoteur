import { Request, Response, NextFunction } from 'express';
import { ClientsService } from './clients.service';
import { sendSuccess, sendPaginated } from '../../utils/response';
import { requireTenantId } from '../../middleware/tenantGuard';
import { NotificationsService } from '../notifications/notifications.service';

export class ClientsController {
  static async findAll(req: Request, res: Response, next: NextFunction) {
    try {
      const tenantId = requireTenantId(req);
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;
      const search = req.query.search as string | undefined;
      const { clients, total } = await ClientsService.findAll(tenantId, page, limit, search);
      sendPaginated(res, clients, total, page, limit);
    } catch (error) {
      next(error);
    }
  }

  static async findById(req: Request, res: Response, next: NextFunction) {
    try {
      const tenantId = requireTenantId(req);
      const client = await ClientsService.findById(req.params.id, tenantId);
      sendSuccess(res, client);
    } catch (error) {
      next(error);
    }
  }

  static async create(req: Request, res: Response, next: NextFunction) {
    try {
      const tenantId = requireTenantId(req);
      const client = await ClientsService.create(req.body, tenantId);

      // Notify admins about new client
      const userName = req.user!.email;
      NotificationsService.notifyAdmins(tenantId, req.user!.userId, {
        type: 'CLIENT_ADDED',
        title: 'Nouveau client',
        message: `${userName} a ajouté un nouveau client : ${client.name}`,
        metadata: JSON.stringify({ clientId: client.id }),
      }).catch(() => {});

      sendSuccess(res, client, 201);
    } catch (error) {
      next(error);
    }
  }

  static async update(req: Request, res: Response, next: NextFunction) {
    try {
      const tenantId = requireTenantId(req);
      const client = await ClientsService.update(req.params.id, tenantId, req.body);
      sendSuccess(res, client);
    } catch (error) {
      next(error);
    }
  }

  static async delete(req: Request, res: Response, next: NextFunction) {
    try {
      const tenantId = requireTenantId(req);
      await ClientsService.delete(req.params.id, tenantId);
      sendSuccess(res, { message: 'Client deleted successfully' });
    } catch (error) {
      next(error);
    }
  }
}
