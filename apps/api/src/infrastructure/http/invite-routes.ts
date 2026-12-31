import { acceptInviteSchema } from '@yagtda/shared';
import type { FastifyInstance } from 'fastify';

import type { AppContainer } from '../../config/container.js';
import { makeAuthenticator } from './authenticate.js';

/** Thin routes: zod parse → use case → serialize (AGENTS.md §2). */
export async function inviteRoutes(app: FastifyInstance, container: AppContainer): Promise<void> {
  app.post(
    '/invites/accept',
    { preHandler: makeAuthenticator(container) },
    async (request) => {
      const input = acceptInviteSchema.parse(request.body);
      return container.acceptInvite.execute(input.token, request.user!.id);
    },
  );
}
