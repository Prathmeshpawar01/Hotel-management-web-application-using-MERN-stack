import { z } from 'zod';
import { PAYMENT_RECORD_METHODS, PAYMENT_RECORD_STATUSES, PAYMENT_REF_TYPES } from '../constants.js';
import { booleanString, objectId, paginationQuery } from './common.js';

export const recordPaymentSchema = z.object({
  refType: z.enum(PAYMENT_REF_TYPES, { errorMap: () => ({ message: 'Choose what is being paid for' }) }),
  refId: objectId,
  // "Online" is reserved for a verified payment provider, so staff cannot choose it here.
  method: z.enum(PAYMENT_RECORD_METHODS.filter((m) => m !== 'Online'), { errorMap: () => ({ message: 'Choose Cash, Card at Hotel, or UPI at Hotel' }) }),
  notes: z.string().trim().max(300).optional(),
});

export const refundSchema = z.object({ notes: z.string().trim().max(300).optional() });

export const paymentQuerySchema = z.object({
  status: z.enum(PAYMENT_RECORD_STATUSES).optional(),
  refType: z.enum(PAYMENT_REF_TYPES).optional(),
  ...paginationQuery,
});

export const usersQuerySchema = z.object({
  role: z.enum(['customer', 'admin', 'all']).default('customer'),
  active: booleanString,
  search: z.string().trim().max(60).optional(),
  includeSeed: booleanString,
  ...paginationQuery,
});

export const userStatusSchema = z.object({ isActive: z.boolean({ required_error: 'isActive is required' }) });
