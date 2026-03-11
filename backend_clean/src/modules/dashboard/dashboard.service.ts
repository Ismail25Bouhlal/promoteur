import prisma from '../../config/database';

export class DashboardService {
  /**
   * Tenant dashboard: financial overview for one company
   */
  static async getTenantDashboard(tenantId: string, projectId?: string) {
    // Build filters: if projectId is provided, scope everything to that project
    const saleWhere: any = { tenantId };
    const expenseWhere: any = { tenantId };
    const apartmentWhere: any = { tenantId };

    if (projectId) {
      saleWhere.apartment = { projectId };
      expenseWhere.projectId = projectId;
      apartmentWhere.projectId = projectId;
    }

    const [
      totalSales,
      totalExpenses,
      apartmentStats,
      recentSales,
      recentExpenses,
      projectCount,
      clientCount,
    ] = await Promise.all([
      // Total sales amount
      prisma.sale.aggregate({
        where: saleWhere,
        _sum: { salePrice: true },
        _count: true,
      }),
      // Total expenses amount
      prisma.expense.aggregate({
        where: expenseWhere,
        _sum: { amount: true },
        _count: true,
      }),
      // Apartment counts by status
      prisma.apartment.groupBy({
        by: ['status'],
        where: apartmentWhere,
        _count: true,
      }),
      // Recent sales (last 5)
      prisma.sale.findMany({
        where: saleWhere,
        orderBy: { saleDate: 'desc' },
        take: 5,
        include: {
          apartment: {
            select: { number: true, project: { select: { name: true } } },
          },
          client: { select: { name: true } },
        },
      }),
      // Recent expenses (last 5)
      prisma.expense.findMany({
        where: expenseWhere,
        orderBy: { expenseDate: 'desc' },
        take: 5,
        include: {
          project: { select: { name: true } },
        },
      }),
      // Total projects
      prisma.project.count({ where: { tenantId } }),
      // Total clients (if filtering by project, count only clients who have sales in that project)
      projectId
        ? prisma.client.count({
            where: {
              tenantId,
              sales: { some: { apartment: { projectId } } },
            },
          })
        : prisma.client.count({ where: { tenantId } }),
    ]);

    const salesAmount = totalSales._sum.salePrice || 0;
    const expensesAmount = totalExpenses._sum.amount || 0;

    const apartmentsByStatus = {
      available: 0,
      reserved: 0,
      sold: 0,
    };
    apartmentStats.forEach((stat) => {
      const key = stat.status.toLowerCase() as keyof typeof apartmentsByStatus;
      apartmentsByStatus[key] = stat._count;
    });

    return {
      revenue: {
        totalSales: salesAmount,
        totalExpenses: expensesAmount,
        grossProfit: salesAmount - expensesAmount,
        salesCount: totalSales._count,
        expensesCount: totalExpenses._count,
      },
      apartments: apartmentsByStatus,
      counts: {
        projects: projectCount,
        clients: clientCount,
      },
      recentSales,
      recentExpenses,
    };
  }

  /**
   * Super Admin dashboard: platform-wide overview
   */
  static async getSuperAdminDashboard() {
    const [
      totalTenants,
      tenantsByStatus,
      recentTenants,
      totalUsers,
    ] = await Promise.all([
      prisma.tenant.count(),
      prisma.tenant.groupBy({
        by: ['subscriptionStatus'],
        _count: true,
      }),
      prisma.tenant.findMany({
        orderBy: { createdAt: 'desc' },
        take: 10,
        include: {
          _count: { select: { users: true, projects: true } },
        },
      }),
      prisma.user.count({ where: { role: { not: 'SUPER_ADMIN' } } }),
    ]);

    const statusCounts = {
      active: 0,
      suspended: 0,
      cancelled: 0,
    };
    tenantsByStatus.forEach((stat) => {
      const key = stat.subscriptionStatus.toLowerCase() as keyof typeof statusCounts;
      statusCounts[key] = stat._count;
    });

    // Estimate MRR: BASIC=500, PRO=1500, ENTERPRISE=5000 (MAD/month)
    const planPrices: Record<string, number> = { STARTER: 500, PRO: 1500, ENTERPRISE: 5000 };
    const activeTenants = await prisma.tenant.findMany({
      where: { subscriptionStatus: 'ACTIVE' },
      select: { subscriptionPlan: true },
    });
    const mrr = activeTenants.reduce((sum, t) => sum + planPrices[t.subscriptionPlan], 0);

    return {
      tenants: {
        total: totalTenants,
        ...statusCounts,
      },
      mrr,
      totalUsers,
      recentTenants,
    };
  }
}
