import { z } from 'zod';

export const createTenantSchema = z.object({
  companyName: z.string().min(2, 'Company name is required'),
  ice: z.string().min(1, 'ICE is required'),
  phone: z.string().min(1, 'Phone is required'),
  subscriptionPlan: z.enum(['STARTER', 'PRO', 'ENTERPRISE']).optional(),
  address: z.string().optional(),
  email: z.string().email().optional(),
  // Also create the first admin user for this tenant
  adminName: z.string().min(2, 'Admin name is required'),
  adminEmail: z.string().email('Invalid admin email'),
  adminPassword: z.string().min(8, 'Admin password must be at least 8 characters'),
});

export const updateTenantSchema = z.object({
  companyName: z.string().min(2).optional(),
  ice: z.string().min(1).optional(),
  phone: z.string().min(1).optional(),
  address: z.string().optional(),
  email: z.string().email().optional(),
  subscriptionPlan: z.enum(['STARTER', 'PRO', 'ENTERPRISE']).optional(),
  subscriptionStatus: z.enum(['ACTIVE', 'SUSPENDED', 'CANCELLED']).optional(),
});

export type CreateTenantInput = z.infer<typeof createTenantSchema>;
export type UpdateTenantInput = z.infer<typeof updateTenantSchema>;
