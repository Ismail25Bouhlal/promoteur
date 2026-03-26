import { z } from 'zod';

export const createExpenseSchema = z.object({
  projectId: z.string().uuid('Invalid project ID'),
  title: z.string().min(1, 'Title is required'),
  amount: z.number().positive('Amount must be positive'),
  paidAmount: z.number().min(0, 'Paid amount cannot be negative').optional(),
  category: z.string().min(1, 'Category is required'),
  paymentMethod: z.enum(['ESPECE', 'CHEQUE']).default('ESPECE'),
  chequeNumber: z.string().optional(),
  chequeDueDate: z
    .string()
    .refine((d) => !isNaN(Date.parse(d)), 'Invalid cheque due date format')
    .optional(),
  fournisseurId: z.string().uuid('Invalid fournisseur ID').optional(),
  expenseDate: z.string().refine((d) => !isNaN(Date.parse(d)), 'Invalid date format'),
}).superRefine((data, ctx) => {
  if (typeof data.paidAmount === 'number' && data.paidAmount > data.amount) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['paidAmount'],
      message: 'Paid amount cannot exceed total amount',
    });
  }

  if (data.paymentMethod === 'CHEQUE') {
    if (!data.chequeNumber || !data.chequeNumber.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['chequeNumber'],
        message: 'Cheque number is required when payment method is cheque',
      });
    }
    if (!data.chequeDueDate) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['chequeDueDate'],
        message: 'Cheque due date is required when payment method is cheque',
      });
    }
  }
});

export const updateExpenseSchema = z.object({
  title: z.string().min(1).optional(),
  amount: z.number().positive().optional(),
  paidAmount: z.number().min(0).optional(),
  category: z.string().min(1).optional(),
  paymentMethod: z.enum(['ESPECE', 'CHEQUE']).optional(),
  chequeNumber: z.string().nullable().optional(),
  chequeDueDate: z
    .string()
    .refine((d) => !isNaN(Date.parse(d)), 'Invalid cheque due date format')
    .nullable()
    .optional(),
  fournisseurId: z.string().uuid('Invalid fournisseur ID').nullable().optional(),
  expenseDate: z
    .string()
    .refine((d) => !isNaN(Date.parse(d)), 'Invalid date format')
    .optional(),
}).superRefine((data, ctx) => {
  if (
    typeof data.amount === 'number' &&
    typeof data.paidAmount === 'number' &&
    data.paidAmount > data.amount
  ) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['paidAmount'],
      message: 'Paid amount cannot exceed total amount',
    });
  }

  if (data.paymentMethod === 'CHEQUE') {
    if (!data.chequeNumber || !data.chequeNumber.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['chequeNumber'],
        message: 'Cheque number is required when payment method is cheque',
      });
    }
    if (!data.chequeDueDate) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['chequeDueDate'],
        message: 'Cheque due date is required when payment method is cheque',
      });
    }
  }
});

export type CreateExpenseInput = z.infer<typeof createExpenseSchema>;
export type UpdateExpenseInput = z.infer<typeof updateExpenseSchema>;
