import { z } from 'zod';
import { ROOM_TYPES } from '../constants.js';

const dateText = (label) => z.string({ required_error: `${label} is required` }).trim().regex(/^\d{4}-\d{2}-\d{2}$/, `${label} must look like 2026-12-24`);

/**
 * Chat history from the browser. Strictly limited so nobody can send huge or odd payloads.
 * Only plain text is accepted; the server decides what is sent to the AI provider.
 */
export const chatSchema = z
  .object({
    messages: z
      .array(
        z.object({
          role: z.enum(['user', 'assistant']),
          content: z.string().trim().min(1, 'Message is empty').max(2000),
        })
      )
      .min(1, 'Send a message')
      .max(20, 'Conversation is too long. Start a new chat.'),
  })
  .superRefine(({ messages }, ctx) => {
    const last = messages[messages.length - 1];
    if (last.role !== 'user') ctx.addIssue({ code: 'custom', path: ['messages'], message: 'The last message must be from you.' });
    if (last.content.length > 1000) ctx.addIssue({ code: 'custom', path: ['messages'], message: 'Please keep your message under 1000 characters.' });
  });

export const roomRecommendSchema = z.object({
  checkIn: dateText('Check-in date'),
  checkOut: dateText('Check-out date'),
  guests: z.coerce.number().int().min(1).max(10).default(1),
  budget: z.coerce.number().positive('Budget must be above zero').max(1000000).optional(),
  type: z.enum(ROOM_TYPES).optional(),
  facilities: z.array(z.string().trim().min(1).max(40)).max(10).default([]),
  notes: z.string().trim().max(300, 'Keep notes under 300 characters').optional(),
});

export const foodRecommendSchema = z.object({
  preference: z.enum(['Veg', 'Non-Veg', 'Any']).default('Any'),
  budget: z.coerce.number().positive('Budget must be above zero').max(100000).optional(),
  category: z.string().trim().toLowerCase().max(60).optional(),
  avoidAllergens: z.array(z.string().trim().min(1).max(40)).max(10).default([]),
  partySize: z.coerce.number().int().min(1).max(20).default(1),
  notes: z.string().trim().max(300, 'Keep notes under 300 characters').optional(),
});

export const reviewSummarySchema = z.object({
  scope: z.enum(['approved', 'all']).default('all'),
});
