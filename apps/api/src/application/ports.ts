import type { User } from '../domain/user.js';

/** Ports (interfaces) implemented by the infrastructure layer (DIP). */

export interface UserRepository {
  findByEmail(email: string): Promise<User | null>;
  findById(id: string): Promise<User | null>;
  findByIds(ids: string[]): Promise<User[]>;
  create(data: { email: string; passwordHash: string; displayName: string }): Promise<User>;
}

export interface PasswordHasher {
  hash(plain: string): Promise<string>;
  compare(plain: string, hash: string): Promise<boolean>;
}

export interface RefreshTokenRepository {
  create(userId: string, tokenHash: string, expiresAt: Date): Promise<void>;
  findValidByHash(tokenHash: string): Promise<{ userId: string; expiresAt: Date } | null>;
  revoke(tokenHash: string): Promise<void>;
}

export interface Session {
  accessToken: string;
  refreshToken: string;
  refreshExpiresAt: Date;
}

export interface TokenService {
  signAccessToken(user: Pick<User, 'id' | 'email'>): Promise<string>;
  verifyAccessToken(token: string): Promise<{ id: string; email: string }>;
  createRefreshToken(): { token: string; expiresAt: Date };
  hashToken(token: string): string;
}
