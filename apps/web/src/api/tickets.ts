import {
  createTicketSchema,
  moveTicketSchema,
  ticketPublicSchema,
  updateTicketSchema,
  type CreateTicketInput,
  type MoveTicketInput,
  type TicketFilters,
  type TicketPublic,
  type UpdateTicketInput,
} from '@yagtda/shared';
import { z } from 'zod';

import { apiFetch } from './client.js';

export function listTickets(projectId: string, filters: TicketFilters = {}): Promise<TicketPublic[]> {
  const query = new URLSearchParams();
  if (filters.status) query.set('status', filters.status);
  if (filters.assignee) query.set('assignee', filters.assignee);
  if (filters.epic) query.set('epic', filters.epic);
  if (filters.sprint) query.set('sprint', filters.sprint);
  const qs = query.toString();
  return apiFetch<{ tickets: TicketPublic[] }>(`/projects/${projectId}/tickets${qs ? `?${qs}` : ''}`, {
    schema: z.object({ tickets: z.array(ticketPublicSchema) }),
  }).then((r) => r.tickets);
}

export function createTicket(projectId: string, input: CreateTicketInput): Promise<TicketPublic> {
  return apiFetch(`/projects/${projectId}/tickets`, {
    method: 'POST',
    body: createTicketSchema.parse(input),
    schema: ticketPublicSchema,
  });
}

export function updateTicket(id: string, input: UpdateTicketInput): Promise<TicketPublic> {
  return apiFetch(`/tickets/${id}`, {
    method: 'PATCH',
    body: updateTicketSchema.parse(input),
    schema: ticketPublicSchema,
  });
}

export function moveTicket(id: string, input: MoveTicketInput): Promise<TicketPublic> {
  return apiFetch(`/tickets/${id}/move`, {
    method: 'PATCH',
    body: moveTicketSchema.parse(input),
    schema: ticketPublicSchema,
  });
}

export function deleteTicket(id: string): Promise<void> {
  return apiFetch(`/tickets/${id}`, { method: 'DELETE' });
}
