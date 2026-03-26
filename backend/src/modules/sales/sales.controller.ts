import { Request, Response, NextFunction } from 'express';
import { SalesService } from './sales.service';
import { sendSuccess, sendPaginated } from '../../utils/response';
import { requireTenantId } from '../../middleware/tenantGuard';
import { NotificationsService } from '../notifications/notifications.service';

export class SalesController {
  static async findAll(req: Request, res: Response, next: NextFunction) {
    try {
      const tenantId = requireTenantId(req);
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;
      const search = req.query.search as string | undefined;
      const statusFilter = req.query.status as string | undefined;
      const { sales, total } = await SalesService.findAll(tenantId, page, limit, search, statusFilter);
      sendPaginated(res, sales, total, page, limit);
    } catch (error) {
      next(error);
    }
  }

  static async findById(req: Request, res: Response, next: NextFunction) {
    try {
      const tenantId = requireTenantId(req);
      const sale = await SalesService.findById(req.params.id, tenantId);
      sendSuccess(res, sale);
    } catch (error) {
      next(error);
    }
  }

  static async create(req: Request, res: Response, next: NextFunction) {
    try {
      const tenantId = requireTenantId(req);
      const sale = await SalesService.create(req.body, tenantId);

      const userName = req.user!.email;
      const unitLabel = sale.apartmentId ? 'appartement' : 'commerce';
      const unitNumber = sale.apartment?.number || sale.store?.number || '';
      const projectName = sale.apartment?.project?.name || sale.store?.project?.name || '';
      const clientName = sale.client?.name || '';
      const isReservation = sale.status === 'RESERVED';

      NotificationsService.notifyFinance(tenantId, req.user!.userId, {
        type: isReservation ? 'RESERVATION_CREATED' : 'SALE_CREATED',
        title: isReservation ? 'Nouvelle réservation' : 'Nouvelle vente',
        message: isReservation
          ? `${userName} a réservé le ${unitLabel} ${unitNumber} (${projectName}) pour ${clientName} — Acompte: ${sale.paidAmount.toLocaleString()} DH / ${sale.salePrice.toLocaleString()} DH`
          : `${userName} a vendu le ${unitLabel} ${unitNumber} (${projectName}) au client ${clientName} pour ${sale.salePrice.toLocaleString()} DH`,
        metadata: JSON.stringify({ saleId: sale.id }),
      }).catch(() => {});

      sendSuccess(res, sale, 201);
    } catch (error) {
      next(error);
    }
  }

  static async completeSale(req: Request, res: Response, next: NextFunction) {
    try {
      const tenantId = requireTenantId(req);
      const sale = await SalesService.completeSale(req.params.id, tenantId, req.body);

      const userName = req.user!.email;
      const unitLabel = sale.apartmentId ? 'appartement' : 'commerce';
      const unitNumber = sale.apartment?.number || sale.store?.number || '';
      const projectName = sale.apartment?.project?.name || sale.store?.project?.name || '';
      const clientName = sale.client?.name || '';

      NotificationsService.notifyFinance(tenantId, req.user!.userId, {
        type: 'RESERVATION_COMPLETED',
        title: 'Réservation complétée',
        message: `${userName} a complété la vente du ${unitLabel} ${unitNumber} (${projectName}) pour ${clientName} — Total: ${sale.salePrice.toLocaleString()} DH`,
        metadata: JSON.stringify({ saleId: sale.id }),
      }).catch(() => {});

      sendSuccess(res, sale);
    } catch (error) {
      next(error);
    }
  }

  static async delete(req: Request, res: Response, next: NextFunction) {
    try {
      const tenantId = requireTenantId(req);
      await SalesService.delete(req.params.id, tenantId);
      sendSuccess(res, { message: 'Sale deleted and property set back to available' });
    } catch (error) {
      next(error);
    }
  }
}
