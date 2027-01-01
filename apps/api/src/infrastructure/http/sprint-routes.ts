import { createSprintSchema, updateSprintSchema } from '@yagtda/shared';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';

import type { AppContainer } from '../../config/container.js';
import { makeAuthenticator } from './authenticate.js';

const projectParams = z.object({ id: z.string().uuid() });
const sprintParams = z.object({ id: z.string().uuid() });

/** Thin routes: zod parse → use case → serialize (AGENTS.md §2). */
export async function sprintRoutes(app: FastifyInstance, container: AppContainer): Promise<void> {
  const auth = { preHandler: makeAuthenticator(container) };

  app.get('/projects/:id/sprints', auth, async (request) => {
    const { id } = projectParams.parse(request.params);
    return { sprints: await container.listSprints.execute(id, request.user!.id) };
  });

  app.post('/projects/:id/sprints', auth, async (request, reply) => {
    const { id } = projectParams.parse(request.params);
    const input = createSprintSchema.parse(request.body);
    const sprint = await container.createSprint.execute(id, request.user!.id, input);
    reply.code(201);
    return sprint;
  });

  app.patch('/sprints/:id', auth, async (request) => {
    const { id } = sprintParams.parse(request.params);
    const input = updateSprintSchema.parse(request.body);
    return container.updateSprint.execute(id, request.user!.id, input);
  });
}
