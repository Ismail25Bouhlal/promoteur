import prisma from '../../config/database';
import { NotFoundError, BadRequestError } from '../../utils/errors';
import { CreateExpenseInput, UpdateExpenseInput } from './expenses.schema';
import { randomUUID } from 'crypto';
import { Prisma } from '@prisma/client';

const prismaAny = prisma as any;

function shouldFallbackToRaw(error: unknown) {
  const message = String((error as any)?.message || '');
  return message.includes('Unknown argument `paidAmount`') || message.includes('Unknown argument `fournisseurId`');
}

async function createExpenseWithRaw(createData: any) {
  const id = randomUUID();
  const nowIso = new Date().toISOString();

  await prisma.$executeRaw`
    INSERT INTO "expenses" (
      "id", "tenantId", "projectId", "title", "amount", "paidAmount", "category",
      "paymentMethod", "chequeNumber", "chequeDueDate", "fournisseurId", "expenseDate", "createdAt", "updatedAt"
    ) VALUES (
      ${id},
      ${createData.tenantId},
      ${createData.projectId},
      ${createData.title},
      ${createData.amount},
      ${createData.paidAmount},
      ${createData.category},
      ${createData.paymentMethod},
      ${createData.chequeNumber ?? null},
      ${createData.chequeDueDate ? new Date(createData.chequeDueDate).toISOString() : null},
      ${createData.fournisseurId ?? null},
      ${new Date(createData.expenseDate).toISOString()},
      ${nowIso},
      ${nowIso}
    )
  `;

  return prismaAny.expense.findFirst({
    where: { id },
    include: {
      project: { select: { name: true } },
      fournisseur: { select: { id: true, name: true } },
    },
  });
}

async function updateExpenseWithRaw(id: string, mergedData: any) {
  const nowIso = new Date().toISOString();

  await prisma.$executeRaw`
    UPDATE "expenses"
    SET
      "title" = ${mergedData.title},
      "amount" = ${mergedData.amount},
      "paidAmount" = ${mergedData.paidAmount},
      "category" = ${mergedData.category},
      "paymentMethod" = ${mergedData.paymentMethod},
      "chequeNumber" = ${mergedData.chequeNumber ?? null},
      "chequeDueDate" = ${mergedData.chequeDueDate ? new Date(mergedData.chequeDueDate).toISOString() : null},
      "fournisseurId" = ${mergedData.fournisseurId ?? null},
      "expenseDate" = ${new Date(mergedData.expenseDate).toISOString()},
      "updatedAt" = ${nowIso}
    WHERE "id" = ${id}
  `;

  return prismaAny.expense.findFirst({
    where: { id },
    include: {
      project: { select: { name: true } },
      fournisseur: { select: { id: true, name: true } },
    },
  });
}

export class ExpensesService {
  static async findAll(
    tenantId: string,
    page = 1,
    limit = 10,
    search?: string,
    projectId?: string,
    category?: string
  ) {
    const where: any = { tenantId };
    if (search) {
      where.title = { contains: search };
    }
    if (projectId) {
      where.projectId = projectId;
    }
    if (category) {
      where.category = category;
    }

    const clauses: Prisma.Sql[] = [Prisma.sql`e."tenantId" = ${tenantId}`];
    if (search) clauses.push(Prisma.sql`e."title" LIKE ${`%${search}%`}`);
    if (projectId) clauses.push(Prisma.sql`e."projectId" = ${projectId}`);
    if (category) clauses.push(Prisma.sql`e."category" = ${category}`);

    const whereSql = Prisma.sql`${Prisma.join(clauses, ' AND ')}`;

    const [rows, total] = await Promise.all([
      prisma.$queryRaw<Array<any>>`
        SELECT
          e."id",
          e."tenantId",
          e."projectId",
          e."title",
          e."amount",
          COALESCE(e."paidAmount", 0) AS "paidAmount",
          e."category",
          e."paymentMethod",
          e."chequeNumber",
          e."chequeDueDate",
          e."fournisseurId",
          e."expenseDate",
          e."createdAt",
          p."name" AS "projectName",
          f."id" AS "fournisseurRefId",
          f."name" AS "fournisseurName"
        FROM "expenses" e
        INNER JOIN "projects" p ON p."id" = e."projectId"
        LEFT JOIN "fournisseurs" f ON f."id" = e."fournisseurId"
        WHERE ${whereSql}
        ORDER BY e."expenseDate" DESC
        LIMIT ${limit}
        OFFSET ${(page - 1) * limit}
      `,
      prismaAny.expense.count({ where }),
    ]);

    const expenses = rows.map((row) => ({
      id: row.id,
      tenantId: row.tenantId,
      projectId: row.projectId,
      title: row.title,
      amount: row.amount,
      paidAmount: row.paidAmount,
      category: row.category,
      paymentMethod: row.paymentMethod,
      chequeNumber: row.chequeNumber,
      chequeDueDate: row.chequeDueDate,
      fournisseurId: row.fournisseurId,
      expenseDate: row.expenseDate,
      createdAt: row.createdAt,
      project: row.projectName ? { name: row.projectName } : undefined,
      fournisseur: row.fournisseurRefId ? { id: row.fournisseurRefId, name: row.fournisseurName } : undefined,
    }));

    return { expenses, total };
  }

  static async findById(id: string, tenantId: string) {
    const rows = await prisma.$queryRaw<Array<any>>`
      SELECT
        e."id",
        e."tenantId",
        e."projectId",
        e."title",
        e."amount",
        COALESCE(e."paidAmount", 0) AS "paidAmount",
        e."category",
        e."paymentMethod",
        e."chequeNumber",
        e."chequeDueDate",
        e."fournisseurId",
        e."expenseDate",
        e."createdAt",
        p."id" AS "projectRefId",
        p."name" AS "projectName",
        f."id" AS "fournisseurRefId",
        f."name" AS "fournisseurName"
      FROM "expenses" e
      INNER JOIN "projects" p ON p."id" = e."projectId"
      LEFT JOIN "fournisseurs" f ON f."id" = e."fournisseurId"
      WHERE e."id" = ${id} AND e."tenantId" = ${tenantId}
      LIMIT 1
    `;

    const row = rows[0];
    const expense = row
      ? {
          id: row.id,
          tenantId: row.tenantId,
          projectId: row.projectId,
          title: row.title,
          amount: row.amount,
          paidAmount: row.paidAmount,
          category: row.category,
          paymentMethod: row.paymentMethod,
          chequeNumber: row.chequeNumber,
          chequeDueDate: row.chequeDueDate,
          fournisseurId: row.fournisseurId,
          expenseDate: row.expenseDate,
          createdAt: row.createdAt,
          project: row.projectRefId ? { id: row.projectRefId, name: row.projectName } : undefined,
          fournisseur: row.fournisseurRefId ? { id: row.fournisseurRefId, name: row.fournisseurName } : undefined,
        }
      : null;

    if (!expense) {
      throw new NotFoundError('Expense not found');
    }

    return expense;
  }

  static async create(data: CreateExpenseInput, tenantId: string) {
    // Verify project belongs to tenant
    const project = await prisma.project.findFirst({
      where: { id: data.projectId, tenantId },
    });

    if (!project) {
      throw new BadRequestError('Project not found or does not belong to your company');
    }

    if (data.fournisseurId && prismaAny.fournisseur?.findFirst) {
      const fournisseur = await prismaAny.fournisseur.findFirst({
        where: { id: data.fournisseurId, tenantId },
      });

      if (!fournisseur) {
        throw new BadRequestError('Fournisseur not found or does not belong to your company');
      }
    }

    const paidAmount = data.paidAmount ?? data.amount;
    if (paidAmount > data.amount) {
      throw new BadRequestError('Paid amount cannot exceed total amount');
    }

    const createData: any = {
      tenantId,
      projectId: data.projectId,
      title: data.title,
      amount: data.amount,
      paidAmount,
      category: data.category,
      paymentMethod: data.paymentMethod,
      chequeNumber: data.paymentMethod === 'CHEQUE' ? data.chequeNumber : null,
      chequeDueDate: data.paymentMethod === 'CHEQUE' && data.chequeDueDate ? new Date(data.chequeDueDate) : null,
      expenseDate: new Date(data.expenseDate),
    };

    if (data.fournisseurId) {
      createData.fournisseurId = data.fournisseurId;
    }

    try {
      return await prismaAny.expense.create({
        data: createData,
        include: {
          project: { select: { name: true } },
          fournisseur: { select: { id: true, name: true } },
        },
      });
    } catch (error: any) {
      // Fallback for stale Prisma client not aware of new columns.
      if (shouldFallbackToRaw(error)) {
        return createExpenseWithRaw(createData);
      }
      throw error;
    }
  }

  static async update(id: string, tenantId: string, data: UpdateExpenseInput) {
    const existingRows = await prisma.$queryRaw<Array<{ id: string; amount: number; paidAmount: number }>>`
      SELECT "id", "amount", COALESCE("paidAmount", 0) AS "paidAmount"
      FROM "expenses"
      WHERE "id" = ${id} AND "tenantId" = ${tenantId}
      LIMIT 1
    `;
    const existing = existingRows[0];
    if (!existing) {
      throw new NotFoundError('Expense not found');
    }

    const nextAmount = typeof data.amount === 'number' ? data.amount : existing.amount;
    const nextPaidAmount = typeof data.paidAmount === 'number' ? data.paidAmount : existing.paidAmount;
    if (nextPaidAmount > nextAmount) {
      throw new BadRequestError('Paid amount cannot exceed total amount');
    }

    const updateData: any = { ...data };
    if (data.expenseDate) {
      updateData.expenseDate = new Date(data.expenseDate);
    }
    if (data.chequeDueDate) {
      updateData.chequeDueDate = new Date(data.chequeDueDate);
    }

    if (data.fournisseurId && prismaAny.fournisseur?.findFirst) {
      const fournisseur = await prismaAny.fournisseur.findFirst({
        where: { id: data.fournisseurId, tenantId },
      });

      if (!fournisseur) {
        throw new BadRequestError('Fournisseur not found or does not belong to your company');
      }
    }

    if (data.fournisseurId === null) {
      updateData.fournisseurId = null;
    }

    if (data.paymentMethod === 'ESPECE') {
      updateData.chequeNumber = null;
      updateData.chequeDueDate = null;
    }

    try {
      return await prismaAny.expense.update({
        where: { id },
        data: updateData,
        include: {
          project: { select: { name: true } },
          fournisseur: { select: { id: true, name: true } },
        },
      });
    } catch (error: any) {
      if (shouldFallbackToRaw(error)) {
        const mergedData = {
          ...existing,
          ...updateData,
        };
        return updateExpenseWithRaw(id, mergedData);
      }
      throw error;
    }
  }

  static async delete(id: string, tenantId: string) {
    const existing = await prismaAny.expense.findFirst({ where: { id, tenantId } });
    if (!existing) {
      throw new NotFoundError('Expense not found');
    }

    await prismaAny.expense.delete({ where: { id } });
  }
}
