import type { FastifyReply, FastifyRequest } from 'fastify';

import type { AppContainer } from '../../config/container.js';

declare module 'fastify' {
  interface FastifyRequest {
    user?: { id: string; email: string };
  }
}

/** Bearer-token auth: verifies the JWT and attaches request.user. */
export function makeAuthenticator(container: AppContainer) {
  return async function authenticate(
    request: FastifyRequest,
    reply: FastifyReply,
  ): Promise<void> {
    const header = request.headers.authorization;
    if (!header?.startsWith('Bearer ')) {
      await reply.code(401).send({ error: { code: 'unauthorized', message: 'Missing token' } });
      return;
    }
    try {
      request.user = await container.tokenService.verifyAccessToken(header.slice(7));
    } catch {
      await reply.code(401).send({ error: { code: 'unauthorized', message: 'Invalid token' } });
    }
  };
}
