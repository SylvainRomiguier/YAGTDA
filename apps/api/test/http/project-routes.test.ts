import { describe, expect, it } from 'vitest';

import { createApp } from '../../src/app.js';
import { buildTestContainer, registerBody, testEnv, tokenFor } from '../helpers/container.js';

async function setup() {
  const app = await createApp({ env: testEnv, container: buildTestContainer() });
  const adminToken = await tokenFor(app);
  const crew = await app.inject({
    method: 'POST',
    url: '/api/v1/crews',
    headers: { authorization: `Bearer ${adminToken}` },
    payload: { name: 'Dock crew' },
  });
  const crewId = crew.json().id as string;
  return { app, adminToken, crewId };
}

describe('project routes', () => {
  it('creates a project (201), lists it, updates and deletes (admin)', async () => {
    const { app, adminToken, crewId } = await setup();

    const created = await app.inject({
      method: 'POST',
      url: `/api/v1/crews/${crewId}/projects`,
      headers: { authorization: `Bearer ${adminToken}` },
      payload: { name: 'Website', color: '#3b82f6', description: 'Marketing site' },
    });
    expect(created.statusCode).toBe(201);
    const projectId = created.json().id as string;
    expect(created.json().color).toBe('#3b82f6');

    const list = await app.inject({
      method: 'GET',
      url: `/api/v1/crews/${crewId}/projects`,
      headers: { authorization: `Bearer ${adminToken}` },
    });
    expect(list.json().projects).toHaveLength(1);

    const single = await app.inject({
      method: 'GET',
      url: `/api/v1/projects/${projectId}`,
      headers: { authorization: `Bearer ${adminToken}` },
    });
    expect(single.statusCode).toBe(200);
    expect(single.json().id).toBe(projectId);

    const missing = await app.inject({
      method: 'GET',
      url: '/api/v1/projects/00000000-0000-4000-8000-000000000009',
      headers: { authorization: `Bearer ${adminToken}` },
    });
    expect(missing.statusCode).toBe(404);

    const updated = await app.inject({
      method: 'PATCH',
      url: `/api/v1/projects/${projectId}`,
      headers: { authorization: `Bearer ${adminToken}` },
      payload: { name: 'Website v2' },
    });
    expect(updated.json().name).toBe('Website v2');

    const deleted = await app.inject({
      method: 'DELETE',
      url: `/api/v1/projects/${projectId}`,
      headers: { authorization: `Bearer ${adminToken}` },
    });
    expect(deleted.statusCode).toBe(204);
    await app.close();
  });

  it('rejects invalid color with 400 and non-member list with 403', async () => {
    const { app, adminToken, crewId } = await setup();

    const bad = await app.inject({
      method: 'POST',
      url: `/api/v1/crews/${crewId}/projects`,
      headers: { authorization: `Bearer ${adminToken}` },
      payload: { name: 'X', color: 'not-a-color' },
    });
    expect(bad.statusCode).toBe(400);

    const otherToken = await tokenFor(app, { ...registerBody, email: 'bob@example.com' });
    const forbidden = await app.inject({
      method: 'GET',
      url: `/api/v1/crews/${crewId}/projects`,
      headers: { authorization: `Bearer ${otherToken}` },
    });
    expect(forbidden.statusCode).toBe(403);
    await app.close();
  });
});
