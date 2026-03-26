import { z } from 'zod';

export const createSaleSchema = z.object({
  apartmentId: z.string().uuid('Invalid apartment ID').optional(),
  storeId: z.string().uuid('Invalid store ID').optional(),
  clientId: z.string().uuid('Invalid client ID'),
  salePrice: z.number().positive('Sale price must be positive'),
  paidAmount: z.number().min(0, 'Paid amount cannot be negative').optional(),
  saleType: z.enum(['SOLD', 'RESERVED']).optional().default('SOLD'),
  paymentMethod: z.enum(['CASH', 'CHEQUE']).optional().default('CASH'),
  chequeNumber: z.string().optional(),
  chequeDueDate: z.string().refine((d) => d === '' || !isNaN(Date.parse(d)), 'Invalid date format').optional().nullable(),
  saleDate: z.string().refine((d) => !isNaN(Date.parse(d)), 'Invalid date format'),
}).superRefine((data, ctx) => {
  const hasApartment = !!data.apartmentId;
  const hasStore = !!data.storeId;

  if (!hasApartment && !hasStore) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['apartmentId'],
      message: 'Apartment or store is required',
    });
  }

  if (hasApartment && hasStore) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['storeId'],
      message: 'Choose either apartment or store, not both',
    });
  }
});

export const completeSaleSchema = z.object({
  additionalAmount: z.number().min(0, 'Amount cannot be negative').optional(),
});

export type CreateSaleInput = z.infer<typeof createSaleSchema>;
export type CompleteSaleInput = z.infer<typeof completeSaleSchema>;
