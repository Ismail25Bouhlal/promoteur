import bcrypt from 'bcryptjs';
import prisma from '../../config/database';
import { ConflictError, NotFoundError } from '../../utils/errors';
import { CreateTenantInput, UpdateTenantInput } from './tenants.schema';
import { NotificationsService } from '../notifications/notifications.service';

export class TenantsService {
  static async findAll(page = 1, limit = 10, search?: string) {
    const where = search
      ? {
          OR: [
            { companyName: { contains: search } },
            { ice: { contains: search } },
          ],
        }
      : {};

    const [tenants, total] = await Promise.all([
      prisma.tenant.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          _count: {
            select: { users: true, projects: true },
          },
        },
      }),
      prisma.tenant.count({ where }),
    ]);

    return { tenants, total };
  }

  static async findById(id: string) {
    const tenant = await prisma.tenant.findUnique({
      where: { id },
      include: {
        _count: {
          select: { users: true, projects: true, apartments: true, sales: true },
        },
      },
    });

    if (!tenant) {
      throw new NotFoundError('Tenant not found');
    }

    return tenant;
  }

  static async create(data: CreateTenantInput) {
    // Check if ICE already exists
    const existing = await prisma.tenant.findUnique({ where: { ice: data.ice } });
    if (existing) {
      throw new ConflictError('A tenant with this ICE already exists');
    }

    // Check if admin email already exists
    const existingUser = await prisma.user.findUnique({ where: { email: data.adminEmail } });
    if (existingUser) {
      throw new ConflictError('A user with this email already exists');
    }

    const passwordHash = await bcrypt.hash(data.adminPassword, 12);

    // Create tenant and admin user in a transaction
    const tenant = await prisma.$transaction(async (tx) => {
      const newTenant = await tx.tenant.create({
        data: {
          companyName: data.companyName,
          ice: data.ice,
          phone: data.phone,
          address: data.address || '',
          email: data.email || '',
          subscriptionPlan: data.subscriptionPlan || 'STARTER',
        },
      });

      await tx.user.create({
        data: {
          tenantId: newTenant.id,
          name: data.adminName,
          email: data.adminEmail,
          passwordHash,
          role: 'TENANT_ADMIN',
        },
      });

      return newTenant;
    });

    // Notify all super admins about the new enterprise
    NotificationsService.notifySuperAdmins({
      type: 'NEW_TENANT_REGISTERED',
      title: 'Nouvelle entreprise créée',
      message: `L'entreprise "${tenant.companyName}" (ICE: ${tenant.ice}) a été ajoutée à la plateforme.`,
      metadata: JSON.stringify({ tenantId: tenant.id, companyName: tenant.companyName }),
    }).catch(() => { /* silent fail */ });

    return tenant;
  }

  static async update(id: string, data: UpdateTenantInput) {
    const existing = await prisma.tenant.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundError('Tenant not found');
    }

    if (data.ice && data.ice !== existing.ice) {
      const iceExists = await prisma.tenant.findUnique({ where: { ice: data.ice } });
      if (iceExists) {
        throw new ConflictError('A tenant with this ICE already exists');
      }
    }

    return prisma.tenant.update({
      where: { id },
      data,
    });
  }

  static async delete(id: string) {
    const existing = await prisma.tenant.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundError('Tenant not found');
    }

    await prisma.tenant.delete({ where: { id } });
  }
}
