import { z } from 'zod';

export const emailSchema = z.string().email().max(254);
export const passwordSchema = z.string().min(8).max(128);

export const registerSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  displayName: z.string().min(1).max(100),
});

export const loginSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
});

export const publicUserSchema = z.object({
  id: z.string().uuid(),
  email: emailSchema,
  displayName: z.string(),
  createdAt: z.string().datetime(),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type PublicUser = z.infer<typeof publicUserSchema>;
