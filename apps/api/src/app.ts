import Fastify, { type FastifyInstance } from 'fastify';

/** Fastify app factory (contract AGENTS.md §2): routes are thin, no business logic here. */
export async function createApp(): Promise<FastifyInstance> {
  const app = Fastify({ logger: false });

  app.get('/healthz', () => ({ status: 'ok' }));
  app.get('/api/v1/health', () => ({ service: '@yagtda/api' }));

  await app.ready();
  return app;
}
