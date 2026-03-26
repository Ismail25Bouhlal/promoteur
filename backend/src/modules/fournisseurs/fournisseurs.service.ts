import prisma from '../../config/database';
import { NotFoundError, BadRequestError } from '../../utils/errors';
import { CreateFournisseurInput, UpdateFournisseurInput } from './fournisseurs.schema';

const prismaAny = prisma as any;
const hasFournisseurDelegate = () => !!prismaAny.fournisseur?.findMany;

export class FournisseursService {
  static async findAll(tenantId: string, page = 1, limit = 10, search?: string) {
    if (!hasFournisseurDelegate()) {
      return { fournisseurs: [], total: 0 };
    }

    const where: any = { tenantId };
    if (search) {
      where.OR = [
        { name: { contains: search } },
        { email: { contains: search } },
        { phone: { contains: search } },
      ];
    }

    const [fournisseurs, total] = await Promise.all([
      prismaAny.fournisseur.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      prismaAny.fournisseur.count({ where }),
    ]);

    return { fournisseurs, total };
  }

  static async findById(id: string, tenantId: string) {
    if (!hasFournisseurDelegate()) {
      throw new NotFoundError('Fournisseur not found');
    }

    const fournisseur = await prismaAny.fournisseur.findFirst({ where: { id, tenantId } });
    if (!fournisseur) {
      throw new NotFoundError('Fournisseur not found');
    }
    return fournisseur;
  }

  static async create(data: CreateFournisseurInput, tenantId: string) {
    if (!hasFournisseurDelegate()) {
      throw new BadRequestError('Fournisseur module not ready. Run prisma migrate and prisma generate.');
    }

    return prismaAny.fournisseur.create({
      data: {
        tenantId,
        name: data.name,
        phone: data.phone || null,
        email: data.email || null,
        address: data.address || null,
      },
    });
  }

  static async update(id: string, tenantId: string, data: UpdateFournisseurInput) {
    if (!hasFournisseurDelegate()) {
      throw new BadRequestError('Fournisseur module not ready. Run prisma migrate and prisma generate.');
    }

    const existing = await prismaAny.fournisseur.findFirst({ where: { id, tenantId } });
    if (!existing) {
      throw new NotFoundError('Fournisseur not found');
    }

    return prismaAny.fournisseur.update({
      where: { id },
      data: {
        ...data,
        phone: data.phone === undefined ? undefined : data.phone || null,
        email: data.email === undefined ? undefined : data.email || null,
        address: data.address === undefined ? undefined : data.address || null,
      },
    });
  }

  static async delete(id: string, tenantId: string) {
    if (!hasFournisseurDelegate()) {
      throw new BadRequestError('Fournisseur module not ready. Run prisma migrate and prisma generate.');
    }

    const existing = await prismaAny.fournisseur.findFirst({ where: { id, tenantId } });
    if (!existing) {
      throw new NotFoundError('Fournisseur not found');
    }

    await prismaAny.fournisseur.delete({ where: { id } });
  }

  static async listAll(tenantId: string) {
    if (!hasFournisseurDelegate()) {
      return [];
    }

    return prismaAny.fournisseur.findMany({
      where: { tenantId },
      orderBy: { name: 'asc' },
      select: { id: true, name: true },
    });
  }
}
