import { describe, expect, it } from 'vitest';

import { createApp } from '../../src/app.js';
import { buildTestContainer, registerBody, testEnv, tokenFor } from '../helpers/container.js';

async function setup() {
  const app = await createApp({ env: testEnv, container: buildTestContainer() });
  const adminToken = await tokenFor(app);
  const created = await app.inject({
    method: 'POST',
    url: '/api/v1/crews',
    headers: { authorization: `Bearer ${adminToken}` },
    payload: { name: 'Dock crew' },
  });
  return { app, adminToken, crewId: created.json().id as string };
}

describe('invite routes', () => {
  it('full flow: admin invites, invitee registers, accepts, sees the crew', async () => {
    const { app, adminToken, crewId } = await setup();

    const inviteRes = await app.inject({
      method: 'POST',
      url: `/api/v1/crews/${crewId}/invites`,
      headers: { authorization: `Bearer ${adminToken}` },
      payload: { email: 'bob@example.com' },
    });
    expect(inviteRes.statusCode).toBe(201);
    const token = inviteRes.json().token as string;

    const bobToken = await tokenFor(app, { ...registerBody, email: 'bob@example.com' });
    const accept = await app.inject({
      method: 'POST',
      url: '/api/v1/invites/accept',
      headers: { authorization: `Bearer ${bobToken}` },
      payload: { token },
    });
    expect(accept.statusCode).toBe(200);
    expect(accept.json().crewId).toBe(crewId);

    const bobCrews = await app.inject({
      method: 'GET',
      url: '/api/v1/crews',
      headers: { authorization: `Bearer ${bobToken}` },
    });
    expect(bobCrews.json().crews).toHaveLength(1);
    expect(bobCrews.json().crews[0].myRole).toBe('member');

    // The invite was consumed on acceptance → replay is 404, not 409.
    const again = await app.inject({
      method: 'POST',
      url: '/api/v1/invites/accept',
      headers: { authorization: `Bearer ${bobToken}` },
      payload: { token },
    });
    expect(again.statusCode).toBe(404);
    await app.close();
  });

  it('non-admin cannot invite; stolen token is 404', async () => {
    const { app, adminToken, crewId } = await setup();

    const bobToken = await tokenFor(app, { ...registerBody, email: 'bob@example.com' });
    const forbidden = await app.inject({
      method: 'POST',
      url: `/api/v1/crews/${crewId}/invites`,
      headers: { authorization: `Bearer ${bobToken}` },
      payload: { email: 'x@example.com' },
    });
    expect(forbidden.statusCode).toBe(403);

    const inviteRes = await app.inject({
      method: 'POST',
      url: `/api/v1/crews/${crewId}/invites`,
      headers: { authorization: `Bearer ${adminToken}` },
      payload: { email: 'bob@example.com' },
    });
    const wrongEmail = await app.inject({
      method: 'POST',
      url: '/api/v1/invites/accept',
      headers: { authorization: `Bearer ${bobToken}` },
      payload: { token: 'stolen' },
    });
    expect(wrongEmail.statusCode).toBe(404);
    expect(inviteRes.json().token).toBeTruthy();
    await app.close();
  });

  it('invalid invite email is 400', async () => {
    const { app, adminToken, crewId } = await setup();
    const res = await app.inject({
      method: 'POST',
      url: `/api/v1/crews/${crewId}/invites`,
      headers: { authorization: `Bearer ${adminToken}` },
      payload: { email: 'not-an-email' },
    });
    expect(res.statusCode).toBe(400);
    await app.close();
  });
});
