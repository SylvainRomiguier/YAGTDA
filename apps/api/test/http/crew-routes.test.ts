import { describe, expect, it } from 'vitest';

import { createApp } from '../../src/app.js';
import { buildTestContainer, registerBody, testEnv, tokenFor } from '../helpers/container.js';

async function setup() {
  const app = await createApp({ env: testEnv, container: buildTestContainer() });
  const token = await tokenFor(app);
  const created = await app.inject({
    method: 'POST',
    url: '/api/v1/crews',
    headers: { authorization: `Bearer ${token}` },
    payload: { name: 'Dock crew' },
  });
  return { app, token, crewId: created.json().id as string };
}

describe('crew routes', () => {
  it('requires a token', async () => {
    const app = await createApp({ env: testEnv, container: buildTestContainer() });
    const res = await app.inject({ method: 'GET', url: '/api/v1/crews' });
    expect(res.statusCode).toBe(401);
    await app.close();
  });

  it('creates a crew (201) and lists it', async () => {
    const { app, token, crewId } = await setup();
    expect(crewId).toBeTruthy();
    const list = await app.inject({
      method: 'GET',
      url: '/api/v1/crews',
      headers: { authorization: `Bearer ${token}` },
    });
    expect(list.statusCode).toBe(200);
    expect(list.json().crews).toHaveLength(1);
    expect(list.json().crews[0].myRole).toBe('admin');
    await app.close();
  });

  it('rejects an empty crew name with 400', async () => {
    const { app, token } = await setup();
    const res = await app.inject({
      method: 'POST',
      url: '/api/v1/crews',
      headers: { authorization: `Bearer ${token}` },
      payload: { name: '' },
    });
    expect(res.statusCode).toBe(400);
    await app.close();
  });

  it('404 for unknown crew, 403 for non-member', async () => {
    const { app, token } = await setup();
    const missing = await app.inject({
      method: 'GET',
      url: '/api/v1/crews/00000000-0000-4000-8000-999999999999',
      headers: { authorization: `Bearer ${token}` },
    });
    expect(missing.statusCode).toBe(404);

    const other = await tokenFor(app, { ...registerBody, email: 'bob@example.com' });
    const forbidden = await app.inject({
      method: 'GET',
      url: `/api/v1/crews/00000000-0000-4000-8000-000000000001`,
      headers: { authorization: `Bearer ${other}` },
    });
    // crew 1 exists in this container (created by first user) — bob is not a member
    expect(forbidden.statusCode).toBe(403);
    await app.close();
  });

  it('member list and removal flow', async () => {
    const { app, token, crewId } = await setup();
    const members = await app.inject({
      method: 'GET',
      url: `/api/v1/crews/${crewId}/members`,
      headers: { authorization: `Bearer ${token}` },
    });
    expect(members.statusCode).toBe(200);
    expect(members.json().members).toHaveLength(1);
    expect(members.json().members[0].role).toBe('admin');

    // removing self as last admin → 409
    const selfId = members.json().members[0].user.id as string;
    const removeSelf = await app.inject({
      method: 'DELETE',
      url: `/api/v1/crews/${crewId}/members/${selfId}`,
      headers: { authorization: `Bearer ${token}` },
    });
    expect(removeSelf.statusCode).toBe(409);
    await app.close();
  });
});
