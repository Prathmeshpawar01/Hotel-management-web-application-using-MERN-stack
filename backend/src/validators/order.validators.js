import { z } from 'zod';
import {
  CATERING_EVENT_TYPES,
  CATERING_STATUSES,
  FOOD_PREFERENCES,
  MAX_QUANTITY_PER_DISH,
  ORDER_PAYMENT_METHODS,
  ORDER_SERVICE_TYPES,
  ORDER_STATUSES,
} from '../constants.js';
import { name, phone } from './auth.validators.js';
import { objectId, paginationQuery } from './common.js';

// The browser sends only ids and quantities. Prices are always looked up on the server.
const cartItems = z
  .array(
    z.object({
      foodItem: objectId,
      quantity: z.coerce.number().int().min(1, 'Quantity must be at least 1').max(MAX_QUANTITY_PER_DISH, `At most ${MAX_QUANTITY_PER_DISH} of one dish`),
    }),
    { required_error: 'Your cart is empty' }
  )
  .min(1, 'Your cart is empty')
  .max(30, 'Too many different dishes in one order');

const serviceType = z.enum(ORDER_SERVICE_TYPES, {
  errorMap: () => ({ message: `Choose ${ORDER_SERVICE_TYPES.join(', ')}` }),
});

export const quoteSchema = z.object({
  items: cartItems,
  serviceType: serviceType.default('Dine-in'),
});

export const placeOrderSchema = z.object({
  items: cartItems,
  serviceType,
  paymentMethod: z.enum(ORDER_PAYMENT_METHODS, { errorMap: () => ({ message: 'Choose a payment method' }) }),
  contactName: name.optional(),
  contactPhone: phone.optional(),
  notes: z.string().trim().max(300, 'Keep notes under 300 characters').optional(),
});

export const myOrdersQuerySchema = z.object({
  view: z.enum(['active', 'past', 'all']).default('all'),
  ...paginationQuery,
});

export const adminOrdersQuerySchema = z.object({
  status: z.enum(ORDER_STATUSES).optional(),
  view: z.enum(['active', 'all']).default('all'),
  search: z.string().trim().max(40).optional(),
  ...paginationQuery,
});

export const updateOrderStatusSchema = z.object({
  status: z.enum(['Preparing', 'Ready', 'Delivered', 'Cancelled'], {
    errorMap: () => ({ message: 'Status must be Preparing, Ready, Delivered, or Cancelled' }),
  }),
});

// ---------- Catering ----------
export const cateringCreateSchema = z.object({
  eventDate: z.string({ required_error: 'Event date is required' }).trim().regex(/^\d{4}-\d{2}-\d{2}$/, 'Event date must look like 2026-12-24'),
  eventType: z.enum(CATERING_EVENT_TYPES, { errorMap: () => ({ message: 'Choose an event type' }) }),
  guestCount: z.coerce.number({ invalid_type_error: 'Enter the number of guests' }).int().min(10, 'Catering starts at 10 guests').max(1000, 'For more than 1000 guests, please call us'),
  foodPreference: z.enum(FOOD_PREFERENCES, { errorMap: () => ({ message: 'Choose Veg, Non-Veg, or Mixed' }) }),
  selectedItems: z.array(objectId).max(20, 'Choose up to 20 dishes').default([]),
  estimatedBudget: z.coerce.number().min(0, 'Budget cannot be negative').max(10000000).optional(),
  specialRequests: z.string().trim().max(1000, 'Keep requests under 1000 characters').optional(),
  contactPhone: phone.optional(),
});


export const myCateringQuerySchema = z.object({ ...paginationQuery });

export const adminCateringQuerySchema = z.object({
  status: z.enum(CATERING_STATUSES).optional(),
  search: z.string().trim().max(40).optional(),
  ...paginationQuery,
});

export const cateringAdminUpdateSchema = z
  .object({
    status: z.enum(['Under Review', 'Quoted', 'Confirmed', 'Rejected', 'Cancelled']).optional(),
    quotedAmount: z.coerce.number().positive('Quote must be above zero').max(10000000).optional(),
    adminNotes: z.string().trim().max(1000).optional(),
  })
  .refine((d) => Object.keys(d).length > 0, { message: 'Send a status, quote, or note', path: ['body'] });
