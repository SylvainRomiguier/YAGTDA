import fastifyCookie from '@fastify/cookie';
import rateLimit from '@fastify/rate-limit';
import Fastify, { type FastifyInstance } from 'fastify';

import { buildContainer, type AppContainer } from './config/container.js';
import { parseEnv, type Env } from './config/env.js';
import { authRoutes } from './infrastructure/http/auth-routes.js';
import { crewRoutes } from './infrastructure/http/crew-routes.js';
import { inviteRoutes } from './infrastructure/http/invite-routes.js';
import { projectRoutes } from './infrastructure/http/project-routes.js';
import { ticketRoutes } from './infrastructure/http/ticket-routes.js';
import { epicRoutes } from './infrastructure/http/epic-routes.js';
import { sprintRoutes } from './infrastructure/http/sprint-routes.js';
import { errorHandler } from './infrastructure/http/error-handler.js';

export interface AppOptions {
  env?: Env;
  container?: AppContainer;
}

/** Fastify app factory (AGENTS.md §2): thin routes, no business logic here. */
export async function createApp(options: AppOptions = {}): Promise<FastifyInstance> {
  const env = options.env ?? parseEnv();
  const container = options.container ?? buildContainer(env);

  const app = Fastify({ logger: false });
  await app.register(fastifyCookie);
  // Opt-in per route (auth routes); no global ceiling for normal API traffic.
  await app.register(rateLimit, { global: false });

  app.setErrorHandler(errorHandler);

  app.get('/healthz', () => ({ status: 'ok' }));
  app.get('/api/v1/health', () => ({ service: '@yagtda/api' }));
  app.register((instance) => authRoutes(instance, container), { prefix: '/api/v1/auth' });
  app.register((instance) => crewRoutes(instance, container), { prefix: '/api/v1' });
  app.register((instance) => inviteRoutes(instance, container), { prefix: '/api/v1' });
  app.register((instance) => projectRoutes(instance, container), { prefix: '/api/v1' });
  app.register((instance) => ticketRoutes(instance, container), { prefix: '/api/v1' });
  app.register((instance) => epicRoutes(instance, container), { prefix: '/api/v1' });
  app.register((instance) => sprintRoutes(instance, container), { prefix: '/api/v1' });

  await app.ready();
  return app;
}
