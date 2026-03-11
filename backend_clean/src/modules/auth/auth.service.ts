import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import prisma from '../../config/database';
import { config } from '../../config';
import { UnauthorizedError, NotFoundError, ConflictError } from '../../utils/errors';
import { LoginInput, RegisterInput, UpdateProfileInput } from './auth.schema';
import { JwtPayload } from '../../middleware/auth';
import { NotificationsService } from '../notifications/notifications.service';

export class AuthService {
  static async login(data: LoginInput) {
    const user = await prisma.user.findUnique({
      where: { email: data.email },
      include: { tenant: true },
    });

    if (!user) {
      throw new UnauthorizedError('Invalid email or password');
    }

    if (!user.isActive) {
      throw new UnauthorizedError('Account is deactivated');
    }

    // Check if tenant is suspended (for non-super-admin users)
    if (user.tenant && user.tenant.subscriptionStatus === 'SUSPENDED') {
      throw new UnauthorizedError('Your company account has been suspended');
    }

    const isPasswordValid = await bcrypt.compare(data.password, user.passwordHash);
    if (!isPasswordValid) {
      throw new UnauthorizedError('Invalid email or password');
    }

    const payload: JwtPayload = {
      userId: user.id,
      email: user.email,
      role: user.role,
      tenantId: user.tenantId,
    };

    const token = jwt.sign(payload, config.jwtSecret, {
      expiresIn: config.jwtExpiresIn as any,
    });

    return {
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        tenantId: user.tenantId,
        companyName: user.tenant?.companyName || null,
      },
    };
  }

  static async register(data: RegisterInput) {
    // Check if email already exists
    const existingUser = await prisma.user.findUnique({
      where: { email: data.email },
    });
    if (existingUser) {
      throw new ConflictError('Un compte avec cet email existe déjà');
    }

    // Check if ICE already exists
    const existingTenant = await prisma.tenant.findFirst({
      where: { ice: data.ice },
    });
    if (existingTenant) {
      throw new ConflictError('Un compte avec ce numéro ICE existe déjà');
    }

    const passwordHash = await bcrypt.hash(data.password, 12);

    // Create tenant and admin user in a transaction
    const result = await prisma.$transaction(async (tx) => {
      const tenant = await tx.tenant.create({
        data: {
          companyName: data.companyName,
          ice: data.ice,
          phone: data.phone,
          email: data.email,
          subscriptionPlan: 'STARTER',
          subscriptionStatus: 'ACTIVE',
        },
      });

      const user = await tx.user.create({
        data: {
          tenantId: tenant.id,
          name: data.name,
          email: data.email,
          passwordHash,
          role: 'TENANT_ADMIN',
          isActive: true,
        },
      });

      return { tenant, user };
    });

    const payload: JwtPayload = {
      userId: result.user.id,
      email: result.user.email,
      role: result.user.role,
      tenantId: result.tenant.id,
    };

    const token = jwt.sign(payload, config.jwtSecret, {
      expiresIn: config.jwtExpiresIn as any,
    });

    // Notify all super admins about the new enterprise registration
    NotificationsService.notifySuperAdmins({
      type: 'NEW_TENANT_REGISTERED',
      title: 'Nouvelle entreprise inscrite',
      message: `L'entreprise "${result.tenant.companyName}" (ICE: ${result.tenant.ice}) vient de s'inscrire sur la plateforme.`,
      metadata: JSON.stringify({ tenantId: result.tenant.id, companyName: result.tenant.companyName }),
    }).catch(() => { /* silent fail – don't block registration */ });

    return {
      token,
      user: {
        id: result.user.id,
        name: result.user.name,
        email: result.user.email,
        role: result.user.role,
        tenantId: result.tenant.id,
        companyName: result.tenant.companyName,
      },
    };
  }

  static async getProfile(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { tenant: true },
    });

    if (!user) {
      throw new NotFoundError('User not found');
    }

    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      tenantId: user.tenantId,
      companyName: user.tenant?.companyName || null,
    };
  }

  static async updateProfile(userId: string, data: UpdateProfileInput) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { tenant: true },
    });

    if (!user) {
      throw new NotFoundError('Utilisateur introuvable');
    }

    // If changing password, verify current password
    if (data.newPassword) {
      if (!data.currentPassword) {
        throw new UnauthorizedError('Le mot de passe actuel est requis');
      }
      const isPasswordValid = await bcrypt.compare(data.currentPassword, user.passwordHash);
      if (!isPasswordValid) {
        throw new UnauthorizedError('Le mot de passe actuel est incorrect');
      }
    }

    // If changing email, check uniqueness
    if (data.email && data.email !== user.email) {
      const existingUser = await prisma.user.findUnique({ where: { email: data.email } });
      if (existingUser) {
        throw new ConflictError('Un compte avec cet email existe déjà');
      }
    }

    // Build update payload
    const userUpdate: any = {};
    if (data.name) userUpdate.name = data.name;
    if (data.email) userUpdate.email = data.email;
    if (data.newPassword) userUpdate.passwordHash = await bcrypt.hash(data.newPassword, 12);

    const result = await prisma.$transaction(async (tx) => {
      const updatedUser = await tx.user.update({
        where: { id: userId },
        data: userUpdate,
        include: { tenant: true },
      });

      // Update company name if user is TENANT_ADMIN and companyName provided
      if (data.companyName && user.role === 'TENANT_ADMIN' && user.tenantId) {
        await tx.tenant.update({
          where: { id: user.tenantId },
          data: { companyName: data.companyName },
        });
      }

      // Re-fetch to get updated tenant info
      return tx.user.findUnique({
        where: { id: userId },
        include: { tenant: true },
      });
    });

    return {
      id: result!.id,
      name: result!.name,
      email: result!.email,
      role: result!.role,
      tenantId: result!.tenantId,
      companyName: result!.tenant?.companyName || null,
    };
  }
}
