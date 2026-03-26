import { z } from 'zod';

export const createFournisseurSchema = z.object({
  name: z.string().min(2, 'Name is required'),
  phone: z.string().optional(),
  email: z.string().email('Invalid email').optional().or(z.literal('')),
  address: z.string().optional(),
});

export const updateFournisseurSchema = z.object({
  name: z.string().min(2).optional(),
  phone: z.string().optional(),
  email: z.string().email().optional().or(z.literal('')),
  address: z.string().optional(),
});

export type CreateFournisseurInput = z.infer<typeof createFournisseurSchema>;
export type UpdateFournisseurInput = z.infer<typeof updateFournisseurSchema>;
