import { z } from 'zod';

export const createExpenseSchema = z.object({
  projectId: z.string().uuid('Invalid project ID'),
  title: z.string().min(1, 'Title is required'),
  amount: z.number().positive('Amount must be positive'),
  category: z.string().min(1, 'Category is required'),
  expenseDate: z.string().refine((d) => !isNaN(Date.parse(d)), 'Invalid date format'),
});

export const updateExpenseSchema = z.object({
  title: z.string().min(1).optional(),
  amount: z.number().positive().optional(),
  category: z.string().min(1).optional(),
  expenseDate: z
    .string()
    .refine((d) => !isNaN(Date.parse(d)), 'Invalid date format')
    .optional(),
});

export type CreateExpenseInput = z.infer<typeof createExpenseSchema>;
export type UpdateExpenseInput = z.infer<typeof updateExpenseSchema>;
