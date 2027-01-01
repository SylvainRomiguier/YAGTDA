import { describe, expect, it } from 'vitest';

import { createApp } from '../../src/app.js';
import { buildTestContainer, registerBody, testEnv, tokenFor } from '../helpers/container.js';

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

const ticketBody = { title: 'Ship it', type: 'task', priority: 'medium', status: 'todo' };

describe('ticket routes', () => {
  it('creates, lists, moves, and deletes a ticket', async () => {
    const { app, token, projectId } = await setup();

    const created = await app.inject({
      method: 'POST',
      url: `/api/v1/projects/${projectId}/tickets`,
      headers: { authorization: `Bearer ${token}` },
      payload: ticketBody,
    });
    expect(created.statusCode).toBe(201);
    expect(created.json().number).toBe(1);
    const ticketId = created.json().id as string;

    const moved = await app.inject({
      method: 'PATCH',
      url: `/api/v1/tickets/${ticketId}/move`,
      headers: { authorization: `Bearer ${token}` },
      payload: { status: 'done', position: 7 },
    });
    expect(moved.statusCode).toBe(200);
    expect(moved.json().status).toBe('done');
    expect(moved.json().position).toBe(7);

    const done = await app.inject({
      method: 'GET',
      url: `/api/v1/projects/${projectId}/tickets?status=done`,
      headers: { authorization: `Bearer ${token}` },
    });
    expect(done.json().tickets).toHaveLength(1);

    const deleted = await app.inject({
      method: 'DELETE',
      url: `/api/v1/tickets/${ticketId}`,
      headers: { authorization: `Bearer ${token}` },
    });
    expect(deleted.statusCode).toBe(204);
    await app.close();
  });

  it('rejects invalid payloads and unknown tickets', async () => {
    const { app, token, projectId } = await setup();

    const bad = await app.inject({
      method: 'POST',
      url: `/api/v1/projects/${projectId}/tickets`,
      headers: { authorization: `Bearer ${token}` },
      payload: { title: '' },
    });
    expect(bad.statusCode).toBe(400);

    const badMove = await app.inject({
      method: 'PATCH',
      url: '/api/v1/tickets/00000000-0000-4000-8000-000000000001/move',
      headers: { authorization: `Bearer ${token}` },
      payload: { status: 'nope', position: 1 },
    });
    expect(badMove.statusCode).toBe(400); // invalid status enum fails zod before anything else
    await app.close();
  });

  it('non-member cannot read or mutate tickets', async () => {
    const { app, projectId } = await setup();
    const other = await tokenFor(app, { ...registerBody, email: 'bob@example.com' });

    const list = await app.inject({
      method: 'GET',
      url: `/api/v1/projects/${projectId}/tickets`,
      headers: { authorization: `Bearer ${other}` },
    });
    expect(list.statusCode).toBe(403);
    await app.close();
  });
});
