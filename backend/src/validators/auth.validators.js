import { z } from 'zod';

export const name = z
  .string({ required_error: 'Full name is required' })
  .trim()
  .min(2, 'Name must be at least 2 characters')
  .max(60, 'Name must be 60 characters or fewer');

const email = z
  .string({ required_error: 'Email is required' })
  .trim()
  .toLowerCase()
  .email('Enter a valid email address')
  .max(254);

/** Accepts "98765 43210", "+91 98765-43210", etc. and stores just the 10 digits. */
export const phone = z
  .string({ required_error: 'Phone number is required' })
  .trim()
  .transform((value) => value.replace(/[\s-]/g, '').replace(/^(\+91|91|0)(?=\d{10}$)/, ''))
  .refine((value) => /^[6-9]\d{9}$/.test(value), 'Enter a valid 10-digit Indian mobile number');

/** bcrypt only uses the first 72 bytes of a password, so longer ones are rejected. */
export const password = z
  .string({ required_error: 'Password is required' })
  .min(8, 'Password must be at least 8 characters')
  .max(72, 'Password must be 72 characters or fewer')
  .refine((value) => /[A-Za-z]/.test(value) && /\d/.test(value), 'Password must include at least one letter and one number');

// z.object() removes unknown fields, so a "role" sent by the browser is silently dropped.
export const registerSchema = z
  .object({
    name,
    email,
    phone,
    password,
    confirmPassword: z.string({ required_error: 'Please confirm your password' }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  })
  .transform(({ confirmPassword: _confirm, ...rest }) => rest);

export const loginSchema = z.object({
  email,
  password: z.string({ required_error: 'Password is required' }).min(1, 'Password is required').max(200),
});

export const updateProfileSchema = z
  .object({ name: name.optional(), phone: phone.optional() })
  .refine((data) => data.name !== undefined || data.phone !== undefined, {
    message: 'Provide a name or phone number to update',
    path: ['body'],
  });

export const changePasswordSchema = z
  .object({
    currentPassword: z.string({ required_error: 'Current password is required' }).min(1, 'Current password is required'),
    newPassword: password,
    confirmPassword: z.string({ required_error: 'Please confirm your new password' }),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  })
  .refine((data) => data.newPassword !== data.currentPassword, {
    message: 'Choose a password different from your current one',
    path: ['newPassword'],
  });
