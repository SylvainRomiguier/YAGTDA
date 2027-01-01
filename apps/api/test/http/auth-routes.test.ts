import { describe, expect, it } from 'vitest';

import { createApp } from '../../src/app.js';
import { buildTestContainer, registerBody, testEnv } from '../helpers/container.js';

function cookieValue(headers: { 'set-cookie'?: unknown }, name: string) {
  const raw = headers['set-cookie'];
  const joined = Array.isArray(raw) ? raw.join('; ') : String(raw ?? '');
  const part = joined.split(`${name}=`)[1];
  return part ? part.split(';')[0] : undefined;
}

describe('auth routes', () => {
  it('registers, logs in, reads /me, and refreshes', async () => {
    const app = await createApp({ env: testEnv, container: buildTestContainer() });

    const register = await app.inject({ method: 'POST', url: '/api/v1/auth/register', payload: registerBody });
    expect(register.statusCode).toBe(201);
    const registerJson = register.json();
    expect(registerJson.user.email).toBe('ada@example.com');
    expect(registerJson.accessToken).toBeTruthy();
    expect(cookieValue(register.headers, 'refresh_token')).toBeTruthy();

    const login = await app.inject({ method: 'POST', url: '/api/v1/auth/login', payload: registerBody });
    expect(login.statusCode).toBe(200);

    const me = await app.inject({
      method: 'GET',
      url: '/api/v1/auth/me',
      headers: { authorization: `Bearer ${registerJson.accessToken}` },
    });
    expect(me.statusCode).toBe(200);
    expect(me.json().user.email).toBe('ada@example.com');

    const cookie = cookieValue(register.headers, 'refresh_token');
    const refresh = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/refresh',
      headers: { cookie: `refresh_token=${cookie}` },
    });
    expect(refresh.statusCode).toBe(200);

    // old refresh token is revoked after rotation
    const reuse = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/refresh',
      headers: { cookie: `refresh_token=${cookie}` },
    });
    expect(reuse.statusCode).toBe(401);

    await app.close();
  });

  it('rejects duplicate registration with 409 and invalid body with 400', async () => {
    const app = await createApp({ env: testEnv, container: buildTestContainer() });
    await app.inject({ method: 'POST', url: '/api/v1/auth/register', payload: registerBody });

    const duplicate = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/register',
      payload: registerBody,
    });
    expect(duplicate.statusCode).toBe(409);
    expect(duplicate.json().error.code).toBe('email_already_used');

    const invalid = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/register',
      payload: { email: 'not-an-email', password: 'x' },
    });
    expect(invalid.statusCode).toBe(400);
    expect(invalid.json().error.code).toBe('validation_error');

    await app.close();
  });

  it('logout revokes the refresh token server-side', async () => {
    const app = await createApp({ env: testEnv, container: buildTestContainer() });
    const register = await app.inject({ method: 'POST', url: '/api/v1/auth/register', payload: registerBody });
    const cookie = cookieValue(register.headers, 'refresh_token');

    const logout = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/logout',
      headers: { cookie: `refresh_token=${cookie}` },
    });
    expect(logout.statusCode).toBe(204);

    // The cookie is dead even though it would still be inside its TTL.
    const refresh = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/refresh',
      headers: { cookie: `refresh_token=${cookie}` },
    });
    expect(refresh.statusCode).toBe(401);

    await app.close();
  });

  it('rejects bad credentials and missing/garbage tokens', async () => {
    const app = await createApp({ env: testEnv, container: buildTestContainer() });
    await app.inject({ method: 'POST', url: '/api/v1/auth/register', payload: registerBody });

    const badLogin = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/login',
      payload: { email: 'ada@example.com', password: 'wrong-password' },
    });
    expect(badLogin.statusCode).toBe(401);

    const noToken = await app.inject({ method: 'GET', url: '/api/v1/auth/me' });
    expect(noToken.statusCode).toBe(401);

    const garbage = await app.inject({
      method: 'GET',
      url: '/api/v1/auth/me',
      headers: { authorization: 'Bearer ***' },
    });
    expect(garbage.statusCode).toBe(401);

    await app.close();
  });
});
