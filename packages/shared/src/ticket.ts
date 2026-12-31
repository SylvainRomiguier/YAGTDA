import { z } from 'zod';

export const ticketTypeSchema = z.enum(['task', 'bug', 'story']);
export const ticketStatusSchema = z.enum(['backlog', 'todo', 'in_progress', 'done']);
export const ticketPrioritySchema = z.enum(['low', 'medium', 'high', 'urgent']);

export const createTicketSchema = z.object({
  title: z.string().min(1).max(300),
  description: z.string().max(10000).optional(),
  type: ticketTypeSchema.default('task'),
  priority: ticketPrioritySchema.default('medium'),
  status: ticketStatusSchema.default('backlog'),
  estimateHours: z.number().positive().nullable().optional(),
  assigneeId: z.string().uuid().nullable().optional(),
  epicId: z.string().uuid().nullable().optional(),
  sprintId: z.string().uuid().nullable().optional(),
});

export const updateTicketSchema = createTicketSchema.partial();

export const moveTicketSchema = z.object({
  status: ticketStatusSchema,
  position: z.number(),
});

export const ticketFiltersSchema = z.object({
  status: ticketStatusSchema.optional(),
  assignee: z.string().uuid().optional(),
  epic: z.string().uuid().optional(),
  sprint: z.string().uuid().optional(),
});

export const ticketPublicSchema = z.object({
  id: z.string().uuid(),
  projectId: z.string().uuid(),
  number: z.number(),
  title: z.string(),
  description: z.string().nullable(),
  type: ticketTypeSchema,
  status: ticketStatusSchema,
  priority: ticketPrioritySchema,
  estimateHours: z.number().nullable(),
  assigneeId: z.string().uuid().nullable(),
  epicId: z.string().uuid().nullable(),
  sprintId: z.string().uuid().nullable(),
  position: z.number(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export type TicketType = z.infer<typeof ticketTypeSchema>;
export type TicketStatus = z.infer<typeof ticketStatusSchema>;
export type TicketPriority = z.infer<typeof ticketPrioritySchema>;

export type CreateTicketInput = z.infer<typeof createTicketSchema>;
export type UpdateTicketInput = z.infer<typeof updateTicketSchema>;
export type MoveTicketInput = z.infer<typeof moveTicketSchema>;
export type TicketFilters = z.infer<typeof ticketFiltersSchema>;
export type TicketPublic = z.infer<typeof ticketPublicSchema>;
