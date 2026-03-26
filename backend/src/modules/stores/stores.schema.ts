import { z } from 'zod';

export const createStoreSchema = z.object({
  projectId: z.string().uuid('Invalid project ID'),
  number: z.string().min(1, 'Store number is required'),
  storeType: z.enum(['BUREAU', 'GARAGE']).optional(),
  floor: z.number().int().min(0, 'Floor must be 0 or above').optional(),
  surface: z.number().positive('Surface must be positive'),
  price: z.number().positive('Price must be positive'),
  status: z.enum(['AVAILABLE', 'RESERVED', 'SOLD']).optional(),
});

export const updateStoreSchema = z.object({
  number: z.string().min(1).optional(),
  storeType: z.enum(['BUREAU', 'GARAGE']).optional(),
  floor: z.number().int().min(0).optional(),
  surface: z.number().positive().optional(),
  price: z.number().positive().optional(),
  status: z.enum(['AVAILABLE', 'RESERVED', 'SOLD']).optional(),
});

export type CreateStoreInput = z.infer<typeof createStoreSchema>;
export type UpdateStoreInput = z.infer<typeof updateStoreSchema>;
