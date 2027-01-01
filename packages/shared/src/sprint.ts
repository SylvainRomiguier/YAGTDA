import { z } from 'zod';

export const sprintStatusSchema = z.enum(['planned', 'active', 'closed']);

export const createSprintSchema = z.object({
  name: z.string().min(1).max(100),
  startsOn: z.string().date().optional(),
  endsOn: z.string().date().optional(),
});

export const updateSprintSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  startsOn: z.string().date().nullable().optional(),
  endsOn: z.string().date().nullable().optional(),
  status: sprintStatusSchema.optional(),
});

export const sprintPublicSchema = z.object({
  id: z.string().uuid(),
  projectId: z.string().uuid(),
  name: z.string(),
  startsOn: z.string().nullable(),
  endsOn: z.string().nullable(),
  status: sprintStatusSchema,
  createdAt: z.string().datetime(),
});

export type CreateSprintInput = z.infer<typeof createSprintSchema>;
export type UpdateSprintInput = z.infer<typeof updateSprintSchema>;
export type SprintPublic = z.infer<typeof sprintPublicSchema>;
