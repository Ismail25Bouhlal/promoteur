import prisma from '../../config/database';
import { NotFoundError, BadRequestError } from '../../utils/errors';
import { CreateSaleInput, CompleteSaleInput } from './sales.schema';

export class SalesService {
  static async findAll(tenantId: string, page = 1, limit = 10, search?: string, statusFilter?: string) {
    const where: any = { tenantId };
    if (search) {
      where.OR = [
        { client: { name: { contains: search } } },
        { apartment: { number: { contains: search } } },
        { store: { number: { contains: search } } },
      ];
    }
    if (statusFilter) {
      where.status = statusFilter;
    }

    const [sales, total] = await Promise.all([
      prisma.sale.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { saleDate: 'desc' },
        include: {
          apartment: {
            select: {
              number: true,
              floor: true,
              surface: true,
              price: true,
              project: { select: { name: true } },
            },
          },
          store: {
            select: {
              number: true,
              floor: true,
              surface: true,
              price: true,
              project: { select: { name: true } },
            },
          },
          client: {
            select: { name: true, cin: true, phone: true },
          },
        },
      }),
      prisma.sale.count({ where }),
    ]);

    return { sales, total };
  }

  static async findById(id: string, tenantId: string) {
    const sale = await prisma.sale.findFirst({
      where: { id, tenantId },
      include: {
        apartment: {
          include: { project: { select: { id: true, name: true } } },
        },
        store: {
          include: { project: { select: { id: true, name: true } } },
        },
        client: true,
      },
    });

    if (!sale) {
      throw new NotFoundError('Sale not found');
    }

    return sale;
  }

  static async create(data: CreateSaleInput, tenantId: string) {
    const isApartmentSale = !!data.apartmentId;

    if (isApartmentSale) {
      const apartment = await prisma.apartment.findFirst({
        where: { id: data.apartmentId, tenantId },
      });

      if (!apartment) {
        throw new NotFoundError('Apartment not found');
      }

      if (apartment.status !== 'AVAILABLE') {
        throw new BadRequestError(`Apartment is not available (current status: ${apartment.status})`);
      }
    } else {
      const store = await prisma.store.findFirst({
        where: { id: data.storeId, tenantId },
      });

      if (!store) {
        throw new NotFoundError('Store not found');
      }

      if (store.status !== 'AVAILABLE') {
        throw new BadRequestError(`Store is not available (current status: ${store.status})`);
      }
    }

    // Verify client belongs to tenant
    const client = await prisma.client.findFirst({
      where: { id: data.clientId, tenantId },
    });

    if (!client) {
      throw new NotFoundError('Client not found');
    }

    const isReservation = data.saleType === 'RESERVED';
    const paidAmount = isReservation ? (data.paidAmount || 0) : data.salePrice;

    if (isReservation && paidAmount <= 0) {
      throw new BadRequestError('Le montant de la réservation doit être supérieur à 0');
    }

    if (paidAmount > data.salePrice) {
      throw new BadRequestError('Le montant payé ne peut pas dépasser le prix de vente');
    }

    // Create sale and update apartment status in a transaction
    const sale = await prisma.$transaction(async (tx) => {
      const newSale = await tx.sale.create({
        data: {
          tenantId,
          apartmentId: data.apartmentId || null,
          storeId: data.storeId || null,
          clientId: data.clientId,
          salePrice: data.salePrice,
          paidAmount,
          status: isReservation ? 'RESERVED' : 'SOLD',
          paymentMethod: data.paymentMethod || 'CASH',
          chequeNumber: data.paymentMethod === 'CHEQUE' ? data.chequeNumber : null,
          chequeDueDate: data.paymentMethod === 'CHEQUE' && data.chequeDueDate ? new Date(data.chequeDueDate) : null,
          saleDate: new Date(data.saleDate),
        },
        include: {
          apartment: {
            select: {
              number: true,
              project: { select: { name: true } },
            },
          },
          store: {
            select: {
              number: true,
              project: { select: { name: true } },
            },
          },
          client: { select: { name: true } },
        },
      });

      if (data.apartmentId) {
        await tx.apartment.update({
          where: { id: data.apartmentId },
          data: { status: isReservation ? 'RESERVED' : 'SOLD' },
        });
      }

      if (data.storeId) {
        await tx.store.update({
          where: { id: data.storeId },
          data: { status: isReservation ? 'RESERVED' : 'SOLD' },
        });
      }

      return newSale;
    });

    return sale;
  }

  static async completeSale(id: string, tenantId: string, data: CompleteSaleInput) {
    const sale = await prisma.sale.findFirst({ where: { id, tenantId } });
    if (!sale) {
      throw new NotFoundError('Sale not found');
    }

    if (sale.status !== 'RESERVED') {
      throw new BadRequestError('Seules les réservations peuvent être complétées');
    }

    const additionalAmount = data.additionalAmount || (sale.salePrice - sale.paidAmount);
    const newPaidAmount = sale.paidAmount + additionalAmount;

    if (newPaidAmount > sale.salePrice) {
      throw new BadRequestError('Le montant total payé dépasse le prix de vente');
    }

    const updatedSale = await prisma.$transaction(async (tx) => {
      const updated = await tx.sale.update({
        where: { id },
        data: {
          paidAmount: newPaidAmount,
          status: 'SOLD',
        },
        include: {
          apartment: {
            select: {
              number: true,
              project: { select: { name: true } },
            },
          },
          store: {
            select: {
              number: true,
              project: { select: { name: true } },
            },
          },
          client: { select: { name: true } },
        },
      });

      if (sale.apartmentId) {
        await tx.apartment.update({
          where: { id: sale.apartmentId },
          data: { status: 'SOLD' },
        });
      }

      if (sale.storeId) {
        await tx.store.update({
          where: { id: sale.storeId },
          data: { status: 'SOLD' },
        });
      }

      return updated;
    });

    return updatedSale;
  }

  static async delete(id: string, tenantId: string) {
    const existing = await prisma.sale.findFirst({ where: { id, tenantId } });
    if (!existing) {
      throw new NotFoundError('Sale not found');
    }

    // Delete sale and set apartment back to AVAILABLE
    await prisma.$transaction(async (tx) => {
      await tx.sale.delete({ where: { id } });
      if (existing.apartmentId) {
        await tx.apartment.update({
          where: { id: existing.apartmentId },
          data: { status: 'AVAILABLE' },
        });
      }
      if (existing.storeId) {
        await tx.store.update({
          where: { id: existing.storeId },
          data: { status: 'AVAILABLE' },
        });
      }
    });
  }
}
