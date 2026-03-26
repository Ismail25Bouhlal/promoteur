import { z } from 'zod';

export const createProjectSchema = z.object({
  name: z.string().min(2, 'Project name is required'),
  description: z.string().optional(),
  projectType: z.enum(['APARTMENTS', 'STORES', 'MIXED']).optional(),
  status: z.enum(['PLANNING', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED']).optional(),
  startDate: z.string().refine((d) => !isNaN(Date.parse(d)), 'Invalid date format'),
  floors: z.number().int().min(1).optional(),
  appartsPerFloor: z.number().int().min(1).optional(),
  apartmentSurface: z.number().positive().optional(),
});

export const updateProjectSchema = z.object({
  name: z.string().min(2).optional(),
  description: z.string().optional(),
  projectType: z.enum(['APARTMENTS', 'STORES', 'MIXED']).optional(),
  status: z.enum(['PLANNING', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED']).optional(),
  startDate: z
    .string()
    .refine((d) => !isNaN(Date.parse(d)), 'Invalid date format')
    .optional(),
});

export type CreateProjectInput = z.infer<typeof createProjectSchema>;
export type UpdateProjectInput = z.infer<typeof updateProjectSchema>;
