import { describe, expect, it } from 'vitest';

import {
  EmailAlreadyUsedError,
  InvalidCredentialsError,
  InvalidSessionError,
  type User,
} from '../../src/domain/user.js';
import type {
  PasswordHasher,
  RefreshTokenRepository,
  TokenService,
  UserRepository,
} from '../../src/application/ports.js';
import { RegisterUser } from '../../src/application/use-cases/register-user.js';
import { LoginUser } from '../../src/application/use-cases/login-user.js';
import { RefreshSession } from '../../src/application/use-cases/refresh-session.js';
import { GetMe } from '../../src/application/use-cases/get-me.js';
import { SessionIssuer } from '../../src/application/services/session-issuer.js';

function makeUser(overrides: Partial<User> = {}): User {
  return {
    id: '11111111-1111-4111-8111-111111111111',
    email: 'ada@example.com',
    passwordHash: 'hashed-password',
    displayName: 'Ada',
    createdAt: new Date('2026-01-01T00:00:00Z'),
    ...overrides,
  };
}

class FakeUserRepository implements UserRepository {
  users = new Map<string, User>();
  async findByEmail(email: string) {
    return [...this.users.values()].find((u) => u.email === email) ?? null;
  }
  async findById(id: string) {
    return this.users.get(id) ?? null;
  }
  async findByIds(ids: string[]) {
    return ids.map((id) => this.users.get(id)).filter((u): u is User => u !== undefined);
  }
  async create(data: { email: string; passwordHash: string; displayName: string }) {
    const user = makeUser({ ...data, id: `id-${this.users.size + 1}` });
    this.users.set(user.id, user);
    return user;
  }
}

class FakeHasher implements PasswordHasher {
  async hash(plain: string) {
    return `hash:${plain}`;
  }
  async compare(plain: string, hashed: string) {
    return hashed === `hash:${plain}`;
  }
}

class FakeRefreshTokens implements RefreshTokenRepository {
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

class FakeTokens implements TokenService {
  private n = 0;
  async signAccessToken(user: { id: string }) {
    return `access-for-${user.id}`;
  }
  async verifyAccessToken(token: string) {
    return { id: token.replace('access-for-', ''), email: 'ada@example.com' };
  }
  createRefreshToken() {
    this.n += 1;
    return { token: `refresh-${this.n}`, expiresAt: new Date(Date.now() + 86_400_000) };
  }
  hashToken(token: string) {
    return `sha:${token}`;
  }
}

function makeStack() {
  const users = new FakeUserRepository();
  const refreshTokens = new FakeRefreshTokens();
  const tokens = new FakeTokens();
  const hasher = new FakeHasher();
  const issuer = new SessionIssuer(tokens, refreshTokens);
  return { users, refreshTokens, tokens, hasher, issuer };
}

describe('RegisterUser', () => {
  it('creates the user and issues a session', async () => {
    const { users, hasher, issuer } = makeStack();
    const result = await new RegisterUser(users, hasher, issuer).execute({
      email: 'ada@example.com',
      password: '***',
      displayName: 'Ada',
    });
    expect(result.user.email).toBe('ada@example.com');
    expect(result.session.accessToken).toContain('access-for-');
    expect(users.users.size).toBe(1);
  });

  it('rejects a duplicate email', async () => {
    const { users, hasher, issuer } = makeStack();
    const useCase = new RegisterUser(users, hasher, issuer);
    const input = { email: 'ada@example.com', password: 'password1', displayName: 'Ada' };
    await useCase.execute(input);
    await expect(useCase.execute(input)).rejects.toThrow(EmailAlreadyUsedError);
  });
});

describe('LoginUser', () => {
  it('returns a session for valid credentials', async () => {
    const { users, hasher, issuer } = makeStack();
    await new RegisterUser(users, hasher, issuer).execute({
      email: 'ada@example.com',
      password: 'password1',
      displayName: 'Ada',
    });
    const result = await new LoginUser(users, hasher, issuer).execute({
      email: 'ada@example.com',
      password: 'password1',
    });
    expect(result.session.refreshToken).toBeTruthy();
  });

  it('rejects a wrong password with the same error as an unknown email', async () => {
    const { users, hasher, issuer } = makeStack();
    await new RegisterUser(users, hasher, issuer).execute({
      email: 'ada@example.com',
      password: 'password1',
      displayName: 'Ada',
    });
    const login = new LoginUser(users, hasher, issuer);
    await expect(
      login.execute({ email: 'ada@example.com', password: 'wrong-password' }),
    ).rejects.toThrow(InvalidCredentialsError);
    await expect(
      login.execute({ email: 'nobody@example.com', password: 'password1' }),
    ).rejects.toThrow(InvalidCredentialsError);
  });
});

describe('RefreshSession', () => {
  it('rotates the refresh token and revokes the old one', async () => {
    const { users, refreshTokens, tokens, hasher, issuer } = makeStack();
    const registered = await new RegisterUser(users, hasher, issuer).execute({
      email: 'ada@example.com',
      password: 'password1',
      displayName: 'Ada',
    });
    const oldHash = tokens.hashToken(registered.session.refreshToken);

    const result = await new RefreshSession(users, refreshTokens, tokens, issuer).execute(
      registered.session.refreshToken,
    );

    expect(result.session.refreshToken).not.toBe(registered.session.refreshToken);
    expect(refreshTokens.tokens.get(oldHash)?.revoked).toBe(true);
  });

  it('rejects an unknown or revoked token', async () => {
    const { users, refreshTokens, tokens, hasher, issuer } = makeStack();
    const refresh = new RefreshSession(users, refreshTokens, tokens, issuer);
    await expect(refresh.execute('refresh-999')).rejects.toThrow(InvalidSessionError);

    const registered = await new RegisterUser(users, hasher, issuer).execute({
      email: 'ada@example.com',
      password: 'password1',
      displayName: 'Ada',
    });
    await refreshTokens.revoke(tokens.hashToken(registered.session.refreshToken));
    await expect(refresh.execute(registered.session.refreshToken)).rejects.toThrow(
      InvalidSessionError,
    );
  });
});

describe('GetMe', () => {
  it('returns the public user', async () => {
    const { users } = makeStack();
    const user = await users.create({
      email: 'ada@example.com',
      passwordHash: 'h',
      displayName: 'Ada',
    });
    const result = await new GetMe(users).execute(user.id);
    expect(result).toMatchObject({ email: 'ada@example.com', displayName: 'Ada' });
    expect(result).not.toHaveProperty('passwordHash');
  });
});
