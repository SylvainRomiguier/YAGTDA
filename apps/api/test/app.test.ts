import { describe, expect, it } from 'vitest';

import { createApp } from '../src/app.js';
import type { Env } from '../src/config/env.js';

const testEnv: Env = {
  NODE_ENV: 'test',
  PORT: 0,
  DATABASE_URL: 'postgres://unused:***@localhost:1/unused',
  JWT_SECRET: 'test-secret-0123456789',
  ACCESS_TOKEN_TTL: '15m',
  REFRESH_TOKEN_TTL_DAYS: 30,
};

describe('createApp', () => {
  it('answers GET /healthz with 200', async () => {
    const app = await createApp({ env: testEnv });
    const res = await app.inject({ method: 'GET', url: '/healthz' });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ status: 'ok' });
    await app.close();
  });

  it('answers GET /api/v1/health with the service name', async () => {
    const app = await createApp({ env: testEnv });
    const res = await app.inject({ method: 'GET', url: '/api/v1/health' });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({ service: '@yagtda/api' });
    await app.close();
  });
});
