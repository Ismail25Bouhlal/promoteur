import { z } from 'zod';

export const createClientSchema = z.object({
  name: z.string().min(2, 'Name is required'),
  cin: z.string().min(1, 'CIN is required'),
  phone: z.string().min(1, 'Phone is required'),
  email: z.string().email('Invalid email').optional().or(z.literal('')),
  address: z.string().optional(),
});

export const updateClientSchema = z.object({
  name: z.string().min(2).optional(),
  cin: z.string().min(1).optional(),
  phone: z.string().min(1).optional(),
  email: z.string().email().optional().or(z.literal('')),
  address: z.string().optional(),
});

export type CreateClientInput = z.infer<typeof createClientSchema>;
export type UpdateClientInput = z.infer<typeof updateClientSchema>;
