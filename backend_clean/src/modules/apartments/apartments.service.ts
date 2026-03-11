import prisma from '../../config/database';
import { NotFoundError, BadRequestError } from '../../utils/errors';
import { CreateApartmentInput, UpdateApartmentInput } from './apartments.schema';

export class ApartmentsService {
  static async findAll(
    tenantId: string,
    page = 1,
    limit = 10,
    search?: string,
    projectId?: string,
    status?: string,
    role?: string,
    userId?: string
  ) {
    const where: any = { tenantId };
    if (search) {
      where.number = { contains: search };
    }
    if (projectId) {
      where.projectId = projectId;
    }
    if (status) {
      where.status = status;
    }

    // COMMERCIAL and FINANCE users only see apartments from assigned projects
    if ((role === 'COMMERCIAL' || role === 'FINANCE') && userId) {
      where.project = { assignments: { some: { userId } } };
    }

    const [apartments, total] = await Promise.all([
      prisma.apartment.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          project: { select: { name: true } },
        },
      }),
      prisma.apartment.count({ where }),
    ]);

    return { apartments, total };
  }

  static async findById(id: string, tenantId: string) {
    const apartment = await prisma.apartment.findFirst({
      where: { id, tenantId },
      include: {
        project: { select: { id: true, name: true } },
        sale: {
          include: {
            client: { select: { id: true, name: true } },
          },
        },
      },
    });

    if (!apartment) {
      throw new NotFoundError('Apartment not found');
    }

    return apartment;
  }

  static async create(data: CreateApartmentInput, tenantId: string) {
    // Verify project belongs to tenant
    const project = await prisma.project.findFirst({
      where: { id: data.projectId, tenantId },
    });

    if (!project) {
      throw new BadRequestError('Project not found or does not belong to your company');
    }

    return prisma.apartment.create({
      data: {
        tenantId,
        projectId: data.projectId,
        number: data.number,
        floor: data.floor,
        surface: data.surface,
        price: data.price,
        status: data.status || 'AVAILABLE',
      },
    });
  }

  static async update(id: string, tenantId: string, data: UpdateApartmentInput) {
    const existing = await prisma.apartment.findFirst({ where: { id, tenantId } });
    if (!existing) {
      throw new NotFoundError('Apartment not found');
    }

    return prisma.apartment.update({
      where: { id },
      data,
    });
  }

  static async delete(id: string, tenantId: string) {
    const existing = await prisma.apartment.findFirst({
      where: { id, tenantId },
      include: { sale: true },
    });
    if (!existing) {
      throw new NotFoundError('Apartment not found');
    }
    if (existing.sale) {
      throw new BadRequestError('Cannot delete an apartment that has been sold');
    }

    await prisma.apartment.delete({ where: { id } });
  }
}
