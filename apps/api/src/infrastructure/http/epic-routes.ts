import { createEpicSchema, updateEpicSchema } from '@yagtda/shared';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';

import type { AppContainer } from '../../config/container.js';
import { makeAuthenticator } from './authenticate.js';

const projectParams = z.object({ id: z.string().uuid() });
const epicParams = z.object({ id: z.string().uuid() });

/** Thin routes: zod parse → use case → serialize (AGENTS.md §2). */
export async function epicRoutes(app: FastifyInstance, container: AppContainer): Promise<void> {
  const auth = { preHandler: makeAuthenticator(container) };

  app.get('/projects/:id/epics', auth, async (request) => {
    const { id } = projectParams.parse(request.params);
    return { epics: await container.listEpics.execute(id, request.user!.id) };
  });

  app.post('/projects/:id/epics', auth, async (request, reply) => {
    const { id } = projectParams.parse(request.params);
    const input = createEpicSchema.parse(request.body);
    const epic = await container.createEpic.execute(id, request.user!.id, input);
    reply.code(201);
    return epic;
  });

  app.patch('/epics/:id', auth, async (request) => {
    const { id } = epicParams.parse(request.params);
    const input = updateEpicSchema.parse(request.body);
    return container.updateEpic.execute(id, request.user!.id, input);
  });

  app.delete('/epics/:id', auth, async (request, reply) => {
    const { id } = epicParams.parse(request.params);
    await container.deleteEpic.execute(id, request.user!.id);
    reply.code(204);
  });
}
