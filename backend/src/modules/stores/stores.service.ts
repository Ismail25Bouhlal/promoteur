import prisma from '../../config/database';
import { NotFoundError, BadRequestError } from '../../utils/errors';
import { CreateStoreInput, UpdateStoreInput } from './stores.schema';

export class StoresService {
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

    if ((role === 'COMMERCIAL' || role === 'FINANCE') && userId) {
      where.project = { assignments: { some: { userId } } };
    }

    const [stores, total] = await Promise.all([
      prisma.store.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          project: { select: { name: true } },
        },
      }),
      prisma.store.count({ where }),
    ]);

    return { stores, total };
  }

  static async findById(id: string, tenantId: string) {
    const store = await prisma.store.findFirst({
      where: { id, tenantId },
      include: {
        project: { select: { id: true, name: true } },
      },
    });

    if (!store) {
      throw new NotFoundError('Store not found');
    }

    return store;
  }

  static async create(data: CreateStoreInput, tenantId: string) {
    const project = await prisma.project.findFirst({
      where: { id: data.projectId, tenantId },
    });

    if (!project) {
      throw new BadRequestError('Project not found or does not belong to your company');
    }

    if (project.projectType === 'APARTMENTS') {
      throw new BadRequestError('This project is apartment-only');
    }

    return prisma.store.create({
      data: {
        tenantId,
        projectId: data.projectId,
        number: data.number,
        ...(data.storeType ? ({ storeType: data.storeType } as any) : ({ storeType: 'BUREAU' } as any)),
        floor: data.floor ?? 0,
        surface: data.surface,
        price: data.price,
        status: data.status || 'AVAILABLE',
      },
    });
  }

  static async update(id: string, tenantId: string, data: UpdateStoreInput) {
    const existing = await prisma.store.findFirst({ where: { id, tenantId } });
    if (!existing) {
      throw new NotFoundError('Store not found');
    }

    return prisma.store.update({
      where: { id },
      data,
    });
  }

  static async delete(id: string, tenantId: string) {
    const existing = await prisma.store.findFirst({ where: { id, tenantId } });
    if (!existing) {
      throw new NotFoundError('Store not found');
    }

    await prisma.store.delete({ where: { id } });
  }
}
