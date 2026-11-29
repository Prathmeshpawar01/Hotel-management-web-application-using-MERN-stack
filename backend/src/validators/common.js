import { z } from 'zod';

export const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id');

/** An image must be a full http(s) URL or a path to an image uploaded to this server. */
export const imageUrl = z
  .string()
  .trim()
  .max(500)
  .refine((v) => /^https?:\/\/\S+$/i.test(v) || /^\/uploads\/[\w.-]+$/.test(v), 'Enter a full image URL starting with http:// or https://');

export const optionalImage = z.union([imageUrl, z.literal('')]).optional();

export const shortText = (max, label) => z.string().trim().min(1, `${label} is required`).max(max, `${label} must be ${max} characters or fewer`);

export const tagList = (maxItems, maxLength) =>
  z.array(z.string().trim().min(1).max(maxLength)).max(maxItems, `No more than ${maxItems} items`);

export const booleanString = z.enum(['true', 'false']).optional();

export const paginationQuery = {
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
};

/** For PATCH/PUT: refuse an empty body. */
export const notEmpty = (schema) =>
  schema.refine((data) => Object.keys(data).length > 0, { message: 'Send at least one field to update', path: ['body'] });
