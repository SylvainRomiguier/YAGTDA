import {
  createTicketSchema,
  moveTicketSchema,
  ticketFiltersSchema,
  updateTicketSchema,
} from '@yagtda/shared';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';

import type { AppContainer } from '../../config/container.js';
import { makeAuthenticator } from './authenticate.js';

const projectParams = z.object({ id: z.string().uuid() });
const ticketParams = z.object({ id: z.string().uuid() });

/** Thin routes: zod parse → use case → serialize (AGENTS.md §2). */
export async function ticketRoutes(app: FastifyInstance, container: AppContainer): Promise<void> {
  const auth = { preHandler: makeAuthenticator(container) };

  app.get('/projects/:id/tickets', auth, async (request) => {
    const { id } = projectParams.parse(request.params);
    const filters = ticketFiltersSchema.parse(request.query);
    return { tickets: await container.listTickets.execute(id, request.user!.id, filters) };
  });

  app.post('/projects/:id/tickets', auth, async (request, reply) => {
    const { id } = projectParams.parse(request.params);
    const input = createTicketSchema.parse(request.body);
    const ticket = await container.createTicket.execute(id, request.user!.id, input);
    reply.code(201);
    return ticket;
  });

  app.patch('/tickets/:id', auth, async (request) => {
    const { id } = ticketParams.parse(request.params);
    const input = updateTicketSchema.parse(request.body);
    return container.updateTicket.execute(id, request.user!.id, input);
  });

  app.patch('/tickets/:id/move', auth, async (request) => {
    const { id } = ticketParams.parse(request.params);
    const input = moveTicketSchema.parse(request.body);
    return container.moveTicket.execute(id, request.user!.id, input);
  });

  app.delete('/tickets/:id', auth, async (request, reply) => {
    const { id } = ticketParams.parse(request.params);
    await container.deleteTicket.execute(id, request.user!.id);
    reply.code(204);
  });
}
