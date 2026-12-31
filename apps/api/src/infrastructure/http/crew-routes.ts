import {
  createInviteSchema,
  crewMemberPublicSchema,
  createCrewSchema,
  updateCrewSchema,
  type CrewMemberPublic,
} from '@yagtda/shared';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';

import type { AppContainer } from '../../config/container.js';
import type { CrewMembership } from '../../domain/crew.js';
import { makeAuthenticator } from './authenticate.js';

const idParams = z.object({ id: z.string().uuid() });
const memberParams = z.object({ id: z.string().uuid(), userId: z.string().uuid() });

/** Thin routes: zod parse → use case → serialize (AGENTS.md §2). */
export async function crewRoutes(app: FastifyInstance, container: AppContainer): Promise<void> {
  const auth = { preHandler: makeAuthenticator(container) };

  app.get('/crews', auth, async (request) => {
    return { crews: await container.listMyCrews.execute(request.user!.id) };
  });

  app.post('/crews', auth, async (request, reply) => {
    const input = createCrewSchema.parse(request.body);
    const crew = await container.createCrew.execute(request.user!.id, input.name);
    reply.code(201);
    return crew;
  });

  app.get('/crews/:id', auth, async (request) => {
    const { id } = idParams.parse(request.params);
    return container.getCrew.execute(id, request.user!.id);
  });

  app.patch('/crews/:id', auth, async (request) => {
    const { id } = idParams.parse(request.params);
    const input = updateCrewSchema.parse(request.body);
    return container.updateCrew.execute(id, request.user!.id, input.name);
  });

  app.delete('/crews/:id', auth, async (request, reply) => {
    const { id } = idParams.parse(request.params);
    await container.deleteCrew.execute(id, request.user!.id);
    reply.code(204);
  });

  app.get('/crews/:id/members', auth, async (request) => {
    const { id } = idParams.parse(request.params);
    const memberships = await container.listMembers.execute(id, request.user!.id);
    const users = await Promise.all(memberships.map((m) => container.userRepo.findById(m.userId)));
    const members = users
      .map((user, i) => (user ? toPublic(memberships[i]!, user) : null))
      .filter((m): m is CrewMemberPublic => m !== null);
    return { members };
  });

  app.delete('/crews/:id/members/:userId', auth, async (request, reply) => {
    const { id, userId } = memberParams.parse(request.params);
    await container.removeMember.execute(id, request.user!.id, userId);
    reply.code(204);
  });

  app.post('/crews/:id/invites', auth, async (request, reply) => {
    const { id } = idParams.parse(request.params);
    const input = createInviteSchema.parse(request.body);
    const invite = await container.createInvite.execute(id, request.user!.id, input.email);
    reply.code(201);
    return invite;
  });

  app.get('/crews/:id/invites', auth, async (request) => {
    const { id } = idParams.parse(request.params);
    return { invites: await container.listInvites.execute(id, request.user!.id) };
  });
}

function toPublic(
  m: CrewMembership,
  user: { id: string; email: string; displayName: string; createdAt: Date },
): CrewMemberPublic {
  return crewMemberPublicSchema.parse({
    user: {
      id: user.id,
      email: user.email,
      displayName: user.displayName,
      createdAt: user.createdAt.toISOString(),
    },
    role: m.role,
    joinedAt: m.joinedAt.toISOString(),
  });
}
