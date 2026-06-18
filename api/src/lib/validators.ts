import { z } from 'zod';

export const askSchema = z.object({
  question: z.string().min(1, 'Question is required').max(1000, 'Question too long'),
  language: z.enum(['en', 'yo', 'ig', 'ha']),
  topic: z.enum(['pregnancy', 'vaccine']).optional(),
});

export const registerTokenSchema = z.object({
  userId: z.string().uuid('Invalid user ID'),
  token: z.string().min(10, 'Invalid push token'),
  platform: z.enum(['ios', 'android']),
});

export type AskInput = z.infer<typeof askSchema>;
export type RegisterTokenInput = z.infer<typeof registerTokenSchema>;
