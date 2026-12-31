import { z } from 'zod';

export const createInviteSchema = z.object({
  email: z.string().email(),
});

export const acceptInviteSchema = z.object({
  token: z.string().min(1),
});

export const invitePublicSchema = z.object({
  id: z.string().uuid(),
  crewId: z.string().uuid(),
  email: z.string(),
  token: z.string(),
  expiresAt: z.string().datetime(),
  createdAt: z.string().datetime(),
});

export type CreateInviteInput = z.infer<typeof createInviteSchema>;
export type AcceptInviteInput = z.infer<typeof acceptInviteSchema>;
export type InvitePublic = z.infer<typeof invitePublicSchema>;
