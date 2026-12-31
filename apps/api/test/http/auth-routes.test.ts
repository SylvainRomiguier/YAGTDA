import { describe, expect, it } from 'vitest';

import { createApp } from '../../src/app.js';
import type { AppContainer } from '../../src/config/container.js';
import {
  type PasswordHasher,
  type RefreshTokenRepository,
  type UserRepository,
} from '../../src/application/ports.js';
import type { User } from '../../src/domain/user.js';
import { JwtTokenService } from '../../src/infrastructure/security/jwt-token-service.js';
import { RegisterUser } from '../../src/application/use-cases/register-user.js';
import { LoginUser } from '../../src/application/use-cases/login-user.js';
import { RefreshSession } from '../../src/application/use-cases/refresh-session.js';
import { GetMe } from '../../src/application/use-cases/get-me.js';
import { SessionIssuer } from '../../src/application/services/session-issuer.js';

const SECRET = new TextEncoder().encode('test-secret-0123456789');

class InMemoryUsers implements UserRepository {
  users = new Map<string, User>();
  async findByEmail(email: string) {
    return [...this.users.values()].find((u) => u.email === email) ?? null;
  }
  async findById(id: string) {
    return this.users.get(id) ?? null;
  }
  async create(data: { email: string; passwordHash: string; displayName: string }) {
    const user: User = {
      id: `00000000-0000-4000-8000-${String(this.users.size + 1).padStart(12, '0')}`,
      createdAt: new Date(),
      ...data,
    };
    this.users.set(user.id, user);
    return user;
  }
}

class PlainHasher implements PasswordHasher {
  async hash(plain: string) {
    return `h:${plain}`;
  }
  async compare(plain: string, hashed: string) {
    return hashed === `h:${plain}`;
  }
}

class InMemoryRefreshTokens implements RefreshTokenRepository {
  tokens = new Map<string, { userId: string; expiresAt: Date; revoked: boolean }>();
  async create(userId: string, tokenHash: string, expiresAt: Date) {
    this.tokens.set(tokenHash, { userId, expiresAt, revoked: false });
  }
  async findValidByHash(tokenHash: string) {
    const t = this.tokens.get(tokenHash);
    if (!t || t.revoked || t.expiresAt <= new Date()) return null;
    return { userId: t.userId, expiresAt: t.expiresAt };
  }
  async revoke(tokenHash: string) {
    const t = this.tokens.get(tokenHash);
    if (t) t.revoked = true;
  }
}

function buildTestContainer(): AppContainer {
  const userRepo = new InMemoryUsers();
  const refreshTokenRepo = new InMemoryRefreshTokens();
  const tokenService = new JwtTokenService(SECRET, '15m', 30);
  const hasher = new PlainHasher();
  const issuer = new SessionIssuer(tokenService, refreshTokenRepo);
  return {
    userRepo,
    refreshTokenRepo,
    hasher,
    tokenService,
    registerUser: new RegisterUser(userRepo, hasher, issuer),
    loginUser: new LoginUser(userRepo, hasher, issuer),
    refreshSession: new RefreshSession(userRepo, refreshTokenRepo, tokenService, issuer),
    getMe: new GetMe(userRepo),
  };
}

const testEnv = {
  NODE_ENV: 'test' as const,
  PORT: 0,
  DATABASE_URL: 'postgres://unused:***@localhost:1/unused',
  JWT_SECRET: 'test-secret-0123456789',
  ACCESS_TOKEN_TTL: '15m',
  REFRESH_TOKEN_TTL_DAYS: 30,
};

const registerBody = { email: 'ada@example.com', password: 'password1', displayName: 'Ada' };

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
