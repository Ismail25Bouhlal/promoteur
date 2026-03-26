import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export const registerSchema = z.object({
  // Company info
  companyName: z.string().min(2, 'Le nom de la société doit contenir au moins 2 caractères'),
  ice: z.string().min(5, 'Le numéro ICE doit contenir au moins 5 caractères'),
  phone: z.string().min(8, 'Le numéro de téléphone doit contenir au moins 8 caractères'),
  // User info
  name: z.string().min(2, 'Le nom doit contenir au moins 2 caractères'),
  email: z.string().email('Adresse email invalide'),
  password: z.string().min(8, 'Le mot de passe doit contenir au moins 8 caractères'),
});

export const verifyRegistrationSchema = z.object({
  pendingRegistrationId: z.string().uuid('Identifiant de verification invalide'),
  code: z
    .string()
    .regex(/^\d{4}$/, 'Le code doit contenir exactement 4 chiffres'),
});

export const resendVerificationCodeSchema = z.object({
  pendingRegistrationId: z.string().uuid('Identifiant de verification invalide'),
  email: z.string().email('Adresse email invalide'),
});

export const forgotPasswordSchema = z.object({
  email: z.string().email('Adresse email invalide'),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(1, 'Token invalide'),
  newPassword: z.string().min(8, 'Le nouveau mot de passe doit contenir au moins 8 caracteres'),
});

export const updateProfileSchema = z.object({
  name: z.string().min(2, 'Le nom doit contenir au moins 2 caractères').optional(),
  email: z.string().email('Adresse email invalide').optional(),
  companyName: z.string().min(2, 'Le nom de la société doit contenir au moins 2 caractères').optional(),
  currentPassword: z.string().min(1, 'Le mot de passe actuel est requis').optional(),
  newPassword: z.string().min(8, 'Le nouveau mot de passe doit contenir au moins 8 caractères').optional(),
}).refine(
  (data) => {
    if (data.newPassword && !data.currentPassword) return false;
    return true;
  },
  { message: 'Le mot de passe actuel est requis pour changer le mot de passe', path: ['currentPassword'] }
);

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type VerifyRegistrationInput = z.infer<typeof verifyRegistrationSchema>;
export type ResendVerificationCodeInput = z.infer<typeof resendVerificationCodeSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
