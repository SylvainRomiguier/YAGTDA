import { describe, expect, it } from 'vitest';

import { createApp } from '../../src/app.js';
import { buildTestContainer, testEnv, tokenFor } from '../helpers/container.js';

async function setup() {
  const app = await createApp({ env: testEnv, container: buildTestContainer() });
  const token = await tokenFor(app);
  const crew = await app.inject({
    method: 'POST',
    url: '/api/v1/crews',
    headers: { authorization: `Bearer ${token}` },
    payload: { name: 'Dock crew' },
  });
  const project = await app.inject({
    method: 'POST',
    url: `/api/v1/crews/${crew.json().id}/projects`,
    headers: { authorization: `Bearer ${token}` },
    payload: { name: 'Website' },
  });
  return { app, token, projectId: project.json().id as string };
}

describe('sprint routes', () => {
  it('creates, activates, closes sprints; enforces one active', async () => {
    const { app, token, projectId } = await setup();

    const s1 = await app.inject({
      method: 'POST',
      url: `/api/v1/projects/${projectId}/sprints`,
      headers: { authorization: `Bearer ${token}` },
      payload: { name: 'Sprint 1', startsOn: '2026-01-05', endsOn: '2026-01-16' },
    });
    expect(s1.statusCode).toBe(201);
    const s1Id = s1.json().id as string;

    const s2 = await app.inject({
      method: 'POST',
      url: `/api/v1/projects/${projectId}/sprints`,
      headers: { authorization: `Bearer ${token}` },
      payload: { name: 'Sprint 2' },
    });
    const s2Id = s2.json().id as string;

    const activate1 = await app.inject({
      method: 'PATCH',
      url: `/api/v1/sprints/${s1Id}`,
      headers: { authorization: `Bearer ${token}` },
      payload: { status: 'active' },
    });
    expect(activate1.json().status).toBe('active');

    const activate2 = await app.inject({
      method: 'PATCH',
      url: `/api/v1/sprints/${s2Id}`,
      headers: { authorization: `Bearer ${token}` },
      payload: { status: 'active' },
    });
    expect(activate2.statusCode).toBe(409);
    expect(activate2.json().error.code).toBe('active_sprint_exists');

    const close = await app.inject({
      method: 'PATCH',
      url: `/api/v1/sprints/${s1Id}`,
      headers: { authorization: `Bearer ${token}` },
      payload: { status: 'closed' },
    });
    expect(close.json().status).toBe('closed');

    const reopen = await app.inject({
      method: 'PATCH',
      url: `/api/v1/sprints/${s1Id}`,
      headers: { authorization: `Bearer ${token}` },
      payload: { status: 'active' },
    });
    expect(reopen.statusCode).toBe(409);
    await app.close();
  });

  it('rejects invalid dates with 400', async () => {
    const { app, token, projectId } = await setup();
    const res = await app.inject({
      method: 'POST',
      url: `/api/v1/projects/${projectId}/sprints`,
      headers: { authorization: `Bearer ${token}` },
      payload: { name: 'Bad', startsOn: 'next monday' },
    });
    expect(res.statusCode).toBe(400);
    await app.close();
  });
});
