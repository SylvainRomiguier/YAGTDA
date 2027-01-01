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

describe('epic routes', () => {
  it('creates, lists, updates, deletes an epic', async () => {
    const { app, token, projectId } = await setup();

    const created = await app.inject({
      method: 'POST',
      url: `/api/v1/projects/${projectId}/epics`,
      headers: { authorization: `Bearer ${token}` },
      payload: { name: 'Core', color: '#22c55e', icon: 'mdi-star' },
    });
    expect(created.statusCode).toBe(201);
    const epicId = created.json().id as string;

    const list = await app.inject({
      method: 'GET',
      url: `/api/v1/projects/${projectId}/epics`,
      headers: { authorization: `Bearer ${token}` },
    });
    expect(list.json().epics).toHaveLength(1);

    const updated = await app.inject({
      method: 'PATCH',
      url: `/api/v1/epics/${epicId}`,
      headers: { authorization: `Bearer ${token}` },
      payload: { name: 'Core v2' },
    });
    expect(updated.json().name).toBe('Core v2');

    const deleted = await app.inject({
      method: 'DELETE',
      url: `/api/v1/epics/${epicId}`,
      headers: { authorization: `Bearer ${token}` },
    });
    expect(deleted.statusCode).toBe(204);
    await app.close();
  });

  it('rejects invalid color and unknown epic', async () => {
    const { app, token, projectId } = await setup();

    const bad = await app.inject({
      method: 'POST',
      url: `/api/v1/projects/${projectId}/epics`,
      headers: { authorization: `Bearer ${token}` },
      payload: { name: 'X', color: 'rainbow' },
    });
    expect(bad.statusCode).toBe(400);

    const missing = await app.inject({
      method: 'PATCH',
      url: '/api/v1/epics/00000000-0000-4000-8000-000000000009',
      headers: { authorization: `Bearer ${token}` },
      payload: { name: 'X' },
    });
    expect(missing.statusCode).toBe(404);
    await app.close();
  });
});
