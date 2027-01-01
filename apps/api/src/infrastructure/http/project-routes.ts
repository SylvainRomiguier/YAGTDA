import { createProjectSchema, updateProjectSchema } from '@yagtda/shared';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';

import type { AppContainer } from '../../config/container.js';
import { makeAuthenticator } from './authenticate.js';

const crewParams = z.object({ id: z.string().uuid() });
const projectParams = z.object({ id: z.string().uuid() });

/** Thin routes: zod parse → use case → serialize (AGENTS.md §2). */
export async function projectRoutes(app: FastifyInstance, container: AppContainer): Promise<void> {
  const auth = { preHandler: makeAuthenticator(container) };

  app.get('/crews/:id/projects', auth, async (request) => {
    const { id } = crewParams.parse(request.params);
    return { projects: await container.listProjects.execute(id, request.user!.id) };
  });

  app.post('/crews/:id/projects', auth, async (request, reply) => {
    const { id } = crewParams.parse(request.params);
    const input = createProjectSchema.parse(request.body);
    const project = await container.createProject.execute(id, request.user!.id, input);
    reply.code(201);
    return project;
  });

  app.get('/projects/:id', auth, async (request) => {
    const { id } = projectParams.parse(request.params);
    return container.getProject.execute(id, request.user!.id);
  });

  app.patch('/projects/:id', auth, async (request) => {
    const { id } = projectParams.parse(request.params);
    const input = updateProjectSchema.parse(request.body);
    return container.updateProject.execute(id, request.user!.id, input);
  });

  app.delete('/projects/:id', auth, async (request, reply) => {
    const { id } = projectParams.parse(request.params);
    await container.deleteProject.execute(id, request.user!.id);
    reply.code(204);
  });
}
