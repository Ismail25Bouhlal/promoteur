import { z } from 'zod';

export const createSaleSchema = z.object({
  apartmentId: z.string().uuid('Invalid apartment ID'),
  clientId: z.string().uuid('Invalid client ID'),
  salePrice: z.number().positive('Sale price must be positive'),
  paidAmount: z.number().min(0, 'Paid amount cannot be negative').optional(),
  saleType: z.enum(['SOLD', 'RESERVED']).optional().default('SOLD'),
  paymentMethod: z.enum(['CASH', 'CHEQUE']).optional().default('CASH'),
  chequeNumber: z.string().optional(),
  chequeDueDate: z.string().refine((d) => !isNaN(Date.parse(d)), 'Invalid date format').optional(),
  saleDate: z.string().refine((d) => !isNaN(Date.parse(d)), 'Invalid date format'),
});

export const completeSaleSchema = z.object({
  additionalAmount: z.number().min(0, 'Amount cannot be negative').optional(),
});

export type CreateSaleInput = z.infer<typeof createSaleSchema>;
export type CompleteSaleInput = z.infer<typeof completeSaleSchema>;
