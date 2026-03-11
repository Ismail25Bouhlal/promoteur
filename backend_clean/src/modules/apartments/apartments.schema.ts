import { z } from 'zod';

export const createApartmentSchema = z.object({
  projectId: z.string().uuid('Invalid project ID'),
  number: z.string().min(1, 'Apartment number is required'),
  floor: z.number().int().min(0, 'Floor must be 0 or above'),
  surface: z.number().positive('Surface must be positive'),
  price: z.number().positive('Price must be positive'),
  status: z.enum(['AVAILABLE', 'RESERVED', 'SOLD']).optional(),
});

export const updateApartmentSchema = z.object({
  number: z.string().min(1).optional(),
  floor: z.number().int().min(0).optional(),
  surface: z.number().positive().optional(),
  price: z.number().positive().optional(),
  status: z.enum(['AVAILABLE', 'RESERVED', 'SOLD']).optional(),
});

export type CreateApartmentInput = z.infer<typeof createApartmentSchema>;
export type UpdateApartmentInput = z.infer<typeof updateApartmentSchema>;
