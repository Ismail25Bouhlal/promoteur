import { Request, Response, NextFunction } from 'express';
import { ProjectsService } from './projects.service';
import { sendSuccess, sendPaginated } from '../../utils/response';
import { requireTenantId } from '../../middleware/tenantGuard';
import { NotificationsService } from '../notifications/notifications.service';

export class ProjectsController {
  static async findAll(req: Request, res: Response, next: NextFunction) {
    try {
      const tenantId = requireTenantId(req);
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;
      const search = req.query.search as string | undefined;
      const role = req.user?.role;
      const userId = req.user?.userId;
      const { projects, total } = await ProjectsService.findAll(tenantId, page, limit, search, role, userId);
      sendPaginated(res, projects, total, page, limit);
    } catch (error) {
      next(error);
    }
  }

  static async findById(req: Request, res: Response, next: NextFunction) {
    try {
      const tenantId = requireTenantId(req);
      const role = req.user?.role;
      const userId = req.user?.userId;
      const project = await ProjectsService.findById(req.params.id, tenantId, role, userId);
      sendSuccess(res, project);
    } catch (error) {
      next(error);
    }
  }

  static async create(req: Request, res: Response, next: NextFunction) {
    try {
      const tenantId = requireTenantId(req);
      const project = await ProjectsService.create(req.body, tenantId);
      sendSuccess(res, project, 201);
    } catch (error) {
      next(error);
    }
  }

  static async update(req: Request, res: Response, next: NextFunction) {
    try {
      const tenantId = requireTenantId(req);
      const project = await ProjectsService.update(req.params.id, tenantId, req.body);
      sendSuccess(res, project);
    } catch (error) {
      next(error);
    }
  }

  static async delete(req: Request, res: Response, next: NextFunction) {
    try {
      const tenantId = requireTenantId(req);
      await ProjectsService.delete(req.params.id, tenantId);
      sendSuccess(res, { message: 'Project deleted successfully' });
    } catch (error) {
      next(error);
    }
  }

  // ─── Assignments ──────────────────────────────────────────

  static async getAssignableUsers(req: Request, res: Response, next: NextFunction) {
    try {
      const tenantId = requireTenantId(req);
      const users = await ProjectsService.getAssignableUsers(tenantId);
      sendSuccess(res, users);
    } catch (error) {
      next(error);
    }
  }

  static async assignUser(req: Request, res: Response, next: NextFunction) {
    try {
      const tenantId = requireTenantId(req);
      const { userId } = req.body;
      const assignment = await ProjectsService.assignUser(req.params.id, userId, tenantId);

      // Send notification to the assigned user
      const projectName = assignment.project?.name || '';
      const roleFr = assignment.user.role === 'COMMERCIAL' ? 'Commercial' : 'Finance';

      NotificationsService.create({
        tenantId,
        userId: assignment.user.id,
        type: 'PROJECT_ASSIGNED',
        title: 'Projet assigné',
        message: `Vous avez été assigné(e) au projet "${projectName}" en tant que ${roleFr}`,
        metadata: JSON.stringify({ projectId: req.params.id }),
      }).catch(() => {});

      sendSuccess(res, assignment, 201);
    } catch (error) {
      next(error);
    }
  }

  static async unassignUser(req: Request, res: Response, next: NextFunction) {
    try {
      const tenantId = requireTenantId(req);
      await ProjectsService.unassignUser(req.params.id, req.params.userId, tenantId);
      sendSuccess(res, { message: 'User unassigned successfully' });
    } catch (error) {
      next(error);
    }
  }
}
