import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import prisma from '../../config/database';
import { config } from '../../config';
import { BadRequestError, UnauthorizedError, NotFoundError, ConflictError } from '../../utils/errors';
import {
  ForgotPasswordInput,
  LoginInput,
  RegisterInput,
  ResetPasswordInput,
  ResendVerificationCodeInput,
  UpdateProfileInput,
  VerifyRegistrationInput,
} from './auth.schema';
import { JwtPayload } from '../../middleware/auth';
import { NotificationsService } from '../notifications/notifications.service';
import { AuthMailer } from './auth.mailer';

const VERIFICATION_CODE_TTL_MINUTES = 10;
const MAX_VERIFICATION_ATTEMPTS = 5;
const PASSWORD_RESET_TTL_MINUTES = 30;

function generateVerificationCode() {
  return Math.floor(1000 + Math.random() * 9000).toString();
}

function hashToken(token: string) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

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
    const now = new Date();

    await prisma.pendingRegistration.deleteMany({
      where: { expiresAt: { lt: now } },
    });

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

    const pendingByIce = await prisma.pendingRegistration.findUnique({
      where: { ice: data.ice },
    });

    if (pendingByIce && pendingByIce.email !== data.email) {
      throw new ConflictError('Une inscription est deja en attente avec ce numero ICE');
    }

    const passwordHash = await bcrypt.hash(data.password, 12);
    const code = generateVerificationCode();
    const codeHash = await bcrypt.hash(code, 8);
    const expiresAt = new Date(now.getTime() + VERIFICATION_CODE_TTL_MINUTES * 60 * 1000);

    const pending = await prisma.pendingRegistration.upsert({
      where: { email: data.email },
      update: {
        companyName: data.companyName,
        ice: data.ice,
        phone: data.phone,
        name: data.name,
        passwordHash,
        codeHash,
        attempts: 0,
        expiresAt,
      },
      create: {
        companyName: data.companyName,
        ice: data.ice,
        phone: data.phone,
        name: data.name,
        email: data.email,
        passwordHash,
        codeHash,
        expiresAt,
      },
    });

    await AuthMailer.sendVerificationCode(data.email, code);

    return {
      pendingRegistrationId: pending.id,
      email: data.email,
      expiresInSeconds: VERIFICATION_CODE_TTL_MINUTES * 60,
    };
  }

  static async verifyRegistration(data: VerifyRegistrationInput) {
    const pending = await prisma.pendingRegistration.findUnique({
      where: { id: data.pendingRegistrationId },
    });

    if (!pending) {
      throw new BadRequestError('Session d\'inscription invalide');
    }

    const now = new Date();
    if (pending.expiresAt < now) {
      await prisma.pendingRegistration.delete({ where: { id: pending.id } });
      throw new BadRequestError('Le code a expire. Veuillez demander un nouveau code');
    }

    if (pending.attempts >= MAX_VERIFICATION_ATTEMPTS) {
      await prisma.pendingRegistration.delete({ where: { id: pending.id } });
      throw new BadRequestError('Trop de tentatives. Veuillez recommencer votre inscription');
    }

    const isCodeValid = await bcrypt.compare(data.code, pending.codeHash);
    if (!isCodeValid) {
      await prisma.pendingRegistration.update({
        where: { id: pending.id },
        data: { attempts: { increment: 1 } },
      });
      throw new BadRequestError('Code de verification invalide');
    }

    const existingUser = await prisma.user.findUnique({
      where: { email: pending.email },
    });
    if (existingUser) {
      await prisma.pendingRegistration.delete({ where: { id: pending.id } });
      throw new ConflictError('Un compte avec cet email existe deja');
    }

    const existingTenant = await prisma.tenant.findFirst({
      where: { ice: pending.ice },
    });
    if (existingTenant) {
      await prisma.pendingRegistration.delete({ where: { id: pending.id } });
      throw new ConflictError('Un compte avec ce numero ICE existe deja');
    }

    // Create tenant and admin user in a transaction
    const result = await prisma.$transaction(async (tx) => {
      const tenant = await tx.tenant.create({
        data: {
          companyName: pending.companyName,
          ice: pending.ice,
          phone: pending.phone,
          email: pending.email,
          subscriptionPlan: 'STARTER',
          subscriptionStatus: 'ACTIVE',
        },
      });

      const user = await tx.user.create({
        data: {
          tenantId: tenant.id,
          name: pending.name,
          email: pending.email,
          passwordHash: pending.passwordHash,
          role: 'TENANT_ADMIN',
          isActive: true,
        },
      });

      await tx.pendingRegistration.delete({ where: { id: pending.id } });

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

  static async resendVerificationCode(data: ResendVerificationCodeInput) {
    const pending = await prisma.pendingRegistration.findUnique({
      where: { id: data.pendingRegistrationId },
    });

    if (!pending || pending.email !== data.email) {
      throw new BadRequestError('Session d\'inscription invalide');
    }

    const code = generateVerificationCode();
    const codeHash = await bcrypt.hash(code, 8);
    const expiresAt = new Date(Date.now() + VERIFICATION_CODE_TTL_MINUTES * 60 * 1000);

    await prisma.pendingRegistration.update({
      where: { id: pending.id },
      data: {
        codeHash,
        attempts: 0,
        expiresAt,
      },
    });

    await AuthMailer.sendVerificationCode(pending.email, code);

    return {
      pendingRegistrationId: pending.id,
      email: pending.email,
      expiresInSeconds: VERIFICATION_CODE_TTL_MINUTES * 60,
    };
  }

  static async requestPasswordReset(data: ForgotPasswordInput) {
    const user = await prisma.user.findUnique({
      where: { email: data.email },
    });

    // Keep same public response regardless of email existence.
    if (!user || !user.isActive) {
      return {
        message: 'Si un compte existe avec cet email, un lien de reinitialisation a ete envoye.',
      };
    }

    const token = crypto.randomBytes(32).toString('hex');
    const tokenHash = hashToken(token);
    const expiresAt = new Date(Date.now() + PASSWORD_RESET_TTL_MINUTES * 60 * 1000);

    await prisma.$executeRaw`
      UPDATE "users"
      SET "resetPasswordTokenHash" = ${tokenHash},
          "resetPasswordExpiresAt" = ${expiresAt.toISOString()},
          "updatedAt" = ${new Date().toISOString()}
      WHERE "id" = ${user.id}
    `;

    const resetUrl = `${config.frontendUrl}/reset-password?token=${token}`;
    await AuthMailer.sendPasswordResetEmail(user.email, user.name, resetUrl);

    return {
      message: 'Si un compte existe avec cet email, un lien de reinitialisation a ete envoye.',
    };
  }

  static async resetPassword(data: ResetPasswordInput) {
    const tokenHash = hashToken(data.token);
    const now = new Date();

    const users = await prisma.$queryRaw<Array<{ id: string }>>`
      SELECT "id"
      FROM "users"
      WHERE "resetPasswordTokenHash" = ${tokenHash}
        AND "resetPasswordExpiresAt" IS NOT NULL
        AND "resetPasswordExpiresAt" > ${now.toISOString()}
      LIMIT 1
    `;

    const user = users[0];

    if (!user) {
      throw new BadRequestError('Lien de reinitialisation invalide ou expire');
    }

    const passwordHash = await bcrypt.hash(data.newPassword, 12);

    await prisma.$executeRaw`
      UPDATE "users"
      SET "passwordHash" = ${passwordHash},
          "resetPasswordTokenHash" = NULL,
          "resetPasswordExpiresAt" = NULL,
          "updatedAt" = ${new Date().toISOString()}
      WHERE "id" = ${user.id}
    `;

    return {
      message: 'Mot de passe reinitialise avec succes',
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
