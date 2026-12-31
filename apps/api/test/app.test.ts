import { describe, expect, it } from 'vitest';

import { createApp } from '../src/app.js';

describe('createApp', () => {
  it('answers GET /healthz with 200', async () => {
    const app = await createApp();
    const res = await app.inject({ method: 'GET', url: '/healthz' });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ status: 'ok' });
    await app.close();
  });

  it('answers GET /api/v1/health with the service name', async () => {
    const app = await createApp();
    const res = await app.inject({ method: 'GET', url: '/api/v1/health' });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({ service: '@yagtda/api' });
    await app.close();
  });
});
