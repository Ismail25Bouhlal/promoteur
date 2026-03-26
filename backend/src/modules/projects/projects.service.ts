import prisma from '../../config/database';
import { NotFoundError, ConflictError, BadRequestError } from '../../utils/errors';
import { CreateProjectInput, UpdateProjectInput } from './projects.schema';

export class ProjectsService {
  static async findAll(tenantId: string, page = 1, limit = 10, search?: string, role?: string, userId?: string) {
    const where: any = { tenantId };
    if (search) {
      where.name = { contains: search };
    }

    // COMMERCIAL and FINANCE users only see projects they are assigned to
    if ((role === 'COMMERCIAL' || role === 'FINANCE') && userId) {
      where.assignments = { some: { userId } };
    }

    const [projects, total] = await Promise.all([
      prisma.project.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          _count: {
            select: { apartments: true, stores: true, expenses: true },
          },
          assignments: {
            include: {
              user: {
                select: { id: true, name: true, email: true, role: true },
              },
            },
          },
        },
      }),
      prisma.project.count({ where }),
    ]);

    return { projects, total };
  }

  static async findById(id: string, tenantId: string, role?: string, userId?: string) {
    const where: any = { id, tenantId };

    // COMMERCIAL and FINANCE users can only access assigned projects
    if ((role === 'COMMERCIAL' || role === 'FINANCE') && userId) {
      where.assignments = { some: { userId } };
    }

    const project = await prisma.project.findFirst({
      where,
      include: {
        _count: {
          select: { apartments: true, stores: true, expenses: true },
        },
        assignments: {
          include: {
            user: {
              select: { id: true, name: true, email: true, role: true },
            },
          },
        },
      },
    });

    if (!project) {
      throw new NotFoundError('Project not found');
    }

    return project;
  }

  static async create(data: CreateProjectInput, tenantId: string) {
    const project = await prisma.project.create({
      data: {
        tenantId,
        name: data.name,
        description: data.description,
        projectType: data.projectType || 'APARTMENTS',
        status: data.status || 'PLANNING',
        startDate: new Date(data.startDate),
      },
    });

    // Auto-create apartments only when project includes apartments.
    if ((project.projectType === 'APARTMENTS' || project.projectType === 'MIXED') && data.floors && data.appartsPerFloor) {
      const apartments = [];
      const apartmentSurface = data.apartmentSurface ?? 0;
      let counter = 1;
      for (let floor = 1; floor <= data.floors; floor++) {
        for (let appart = 1; appart <= data.appartsPerFloor; appart++) {
          apartments.push({
            tenantId,
            projectId: project.id,
            number: `${counter}`,
            floor,
            surface: apartmentSurface,
            price: 0,
            status: 'AVAILABLE',
          });
          counter++;
        }
      }
      await prisma.apartment.createMany({ data: apartments });
    }

    return project;
  }

  static async update(id: string, tenantId: string, data: UpdateProjectInput) {
    const existing = await prisma.project.findFirst({ where: { id, tenantId } });
    if (!existing) {
      throw new NotFoundError('Project not found');
    }

    const updateData: any = { ...data };
    if (data.startDate) {
      updateData.startDate = new Date(data.startDate);
    }

    return prisma.project.update({
      where: { id },
      data: updateData,
    });
  }

  static async delete(id: string, tenantId: string) {
    const existing = await prisma.project.findFirst({ where: { id, tenantId } });
    if (!existing) {
      throw new NotFoundError('Project not found');
    }

    await prisma.project.delete({ where: { id } });
  }

  // ─── Assignments ──────────────────────────────────────────

  static async getAssignableUsers(tenantId: string) {
    return prisma.user.findMany({
      where: {
        tenantId,
        isActive: true,
        role: { in: ['COMMERCIAL', 'FINANCE'] },
      },
      select: { id: true, name: true, email: true, role: true },
      orderBy: { name: 'asc' },
    });
  }

  static async assignUser(projectId: string, userId: string, tenantId: string) {
    const project = await prisma.project.findFirst({ where: { id: projectId, tenantId } });
    if (!project) {
      throw new NotFoundError('Project not found');
    }

    const user = await prisma.user.findFirst({
      where: { id: userId, tenantId, isActive: true, role: { in: ['COMMERCIAL', 'FINANCE'] } },
    });
    if (!user) {
      throw new BadRequestError('User not found or cannot be assigned');
    }

    // Check if already assigned
    const existing = await prisma.projectAssignment.findUnique({
      where: { projectId_userId: { projectId, userId } },
    });
    if (existing) {
      throw new ConflictError('Cet utilisateur est déjà assigné à ce projet');
    }

    const assignment = await prisma.projectAssignment.create({
      data: { projectId, userId, role: user.role },
      include: {
        user: { select: { id: true, name: true, email: true, role: true } },
        project: { select: { name: true } },
      },
    });

    return assignment;
  }

  static async unassignUser(projectId: string, userId: string, tenantId: string) {
    const project = await prisma.project.findFirst({ where: { id: projectId, tenantId } });
    if (!project) {
      throw new NotFoundError('Project not found');
    }

    const assignment = await prisma.projectAssignment.findUnique({
      where: { projectId_userId: { projectId, userId } },
    });
    if (!assignment) {
      throw new NotFoundError('Assignment not found');
    }

    await prisma.projectAssignment.delete({
      where: { projectId_userId: { projectId, userId } },
    });
  }
}
