import prisma from '../../config/database';
import { NotFoundError, BadRequestError } from '../../utils/errors';
import { CreateExpenseInput, UpdateExpenseInput } from './expenses.schema';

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

    const [expenses, total] = await Promise.all([
      prisma.expense.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { expenseDate: 'desc' },
        include: {
          project: { select: { name: true } },
        },
      }),
      prisma.expense.count({ where }),
    ]);

    return { expenses, total };
  }

  static async findById(id: string, tenantId: string) {
    const expense = await prisma.expense.findFirst({
      where: { id, tenantId },
      include: {
        project: { select: { id: true, name: true } },
      },
    });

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

    return prisma.expense.create({
      data: {
        tenantId,
        projectId: data.projectId,
        title: data.title,
        amount: data.amount,
        category: data.category,
        expenseDate: new Date(data.expenseDate),
      },
      include: {
        project: { select: { name: true } },
      },
    });
  }

  static async update(id: string, tenantId: string, data: UpdateExpenseInput) {
    const existing = await prisma.expense.findFirst({ where: { id, tenantId } });
    if (!existing) {
      throw new NotFoundError('Expense not found');
    }

    const updateData: any = { ...data };
    if (data.expenseDate) {
      updateData.expenseDate = new Date(data.expenseDate);
    }

    return prisma.expense.update({
      where: { id },
      data: updateData,
      include: {
        project: { select: { name: true } },
      },
    });
  }

  static async delete(id: string, tenantId: string) {
    const existing = await prisma.expense.findFirst({ where: { id, tenantId } });
    if (!existing) {
      throw new NotFoundError('Expense not found');
    }

    await prisma.expense.delete({ where: { id } });
  }
}
