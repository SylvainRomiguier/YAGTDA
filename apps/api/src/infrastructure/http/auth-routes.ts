import type { FastifyInstance } from 'fastify';
import { loginSchema, registerSchema } from '@yagtda/shared';

import type { AppContainer } from '../../config/container.js';
import { makeAuthenticator } from './authenticate.js';

const REFRESH_COOKIE = 'refresh_token';

function refreshCookieOptions(maxAgeSeconds: number) {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    path: '/api/v1/auth',
    maxAge: maxAgeSeconds,
  };
}

/** Thin routes: zod parse → use case → serialize (AGENTS.md §2). */
export async function authRoutes(app: FastifyInstance, container: AppContainer): Promise<void> {
  app.post('/register', async (request, reply) => {
    const input = registerSchema.parse(request.body);
    const { user, session } = await container.registerUser.execute(input);
    reply
      .code(201)
      .setCookie(REFRESH_COOKIE, session.refreshToken, refreshCookieOptions(60 * 60 * 24 * 30))
      .send({ user, accessToken: session.accessToken });
  });

  app.post('/login', async (request, reply) => {
    const input = loginSchema.parse(request.body);
    const { user, session } = await container.loginUser.execute(input);
    reply
      .setCookie(REFRESH_COOKIE, session.refreshToken, refreshCookieOptions(60 * 60 * 24 * 30))
      .send({ user, accessToken: session.accessToken });
  });

  app.post('/refresh', async (_request, reply) => {
    const token = (_request.cookies as Record<string, string> | undefined)?.[REFRESH_COOKIE];
    if (!token) {
      await reply.code(401).send({ error: { code: 'invalid_credentials', message: 'No session' } });
      return;
    }
    const { user, session } = await container.refreshSession.execute(token);
    reply
      .setCookie(REFRESH_COOKIE, session.refreshToken, refreshCookieOptions(60 * 60 * 24 * 30))
      .send({ user, accessToken: session.accessToken });
  });

  app.get('/me', { preHandler: makeAuthenticator(container) }, async (request, reply) => {
    const user = await container.getMe.execute(request.user!.id);
    reply.send({ user });
  });
}
