import prisma from '../../config/database';
import { NotFoundError } from '../../utils/errors';
import { CreateClientInput, UpdateClientInput } from './clients.schema';

export class ClientsService {
  static async findAll(tenantId: string, page = 1, limit = 10, search?: string) {
    const where: any = { tenantId };
    if (search) {
      where.OR = [
        { name: { contains: search } },
        { cin: { contains: search } },
        { phone: { contains: search } },
      ];
    }

    const [clients, total] = await Promise.all([
      prisma.client.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          _count: { select: { sales: true } },
        },
      }),
      prisma.client.count({ where }),
    ]);

    return { clients, total };
  }

  static async findById(id: string, tenantId: string) {
    const client = await prisma.client.findFirst({
      where: { id, tenantId },
      include: {
        sales: {
          include: {
            apartment: {
              select: { number: true, project: { select: { name: true } } },
            },
          },
        },
      },
    });

    if (!client) {
      throw new NotFoundError('Client not found');
    }

    return client;
  }

  static async create(data: CreateClientInput, tenantId: string) {
    return prisma.client.create({
      data: {
        tenantId,
        name: data.name,
        cin: data.cin,
        phone: data.phone,
        email: data.email || null,
        address: data.address || null,
      },
    });
  }

  static async update(id: string, tenantId: string, data: UpdateClientInput) {
    const existing = await prisma.client.findFirst({ where: { id, tenantId } });
    if (!existing) {
      throw new NotFoundError('Client not found');
    }

    return prisma.client.update({
      where: { id },
      data,
    });
  }

  static async delete(id: string, tenantId: string) {
    const existing = await prisma.client.findFirst({
      where: { id, tenantId },
      include: { sales: true },
    });
    if (!existing) {
      throw new NotFoundError('Client not found');
    }

    await prisma.client.delete({ where: { id } });
  }
}
