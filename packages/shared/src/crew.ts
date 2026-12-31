import { z } from 'zod';

import { publicUserSchema } from './auth.js';

export const crewRoleSchema = z.enum(['admin', 'member']);

export const createCrewSchema = z.object({
  name: z.string().min(1).max(100),
});

export const updateCrewSchema = createCrewSchema;

export const crewPublicSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  createdAt: z.string().datetime(),
});

export const crewWithRoleSchema = crewPublicSchema.extend({
  myRole: crewRoleSchema,
});

export const crewMemberPublicSchema = z.object({
  user: publicUserSchema,
  role: crewRoleSchema,
  joinedAt: z.string().datetime(),
});

export type CrewRole = z.infer<typeof crewRoleSchema>;
export type CreateCrewInput = z.infer<typeof createCrewSchema>;
export type UpdateCrewInput = z.infer<typeof updateCrewSchema>;
export type CrewPublic = z.infer<typeof crewPublicSchema>;
export type CrewWithRole = z.infer<typeof crewWithRoleSchema>;
export type CrewMemberPublic = z.infer<typeof crewMemberPublicSchema>;
