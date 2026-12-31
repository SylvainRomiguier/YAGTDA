import { createHash, randomBytes } from 'node:crypto';

import { jwtVerify, SignJWT } from 'jose';

import type { TokenService } from '../../application/ports.js';
import type { User } from '../../domain/user.js';

const ALG = 'HS256';

export class JwtTokenService implements TokenService {
  constructor(
    private readonly secret: Uint8Array,
    private readonly accessTtl: string,
    private readonly refreshTtlDays: number,
  ) {}

  async signAccessToken(user: Pick<User, 'id' | 'email'>): Promise<string> {
    return new SignJWT({ sub: user.id, email: user.email })
      .setProtectedHeader({ alg: ALG })
      .setIssuedAt()
      .setExpirationTime(this.accessTtl)
      .sign(this.secret);
  }

  async verifyAccessToken(token: string): Promise<{ id: string; email: string }> {
    const { payload } = await jwtVerify(token, this.secret, { algorithms: [ALG] });
    if (typeof payload.sub !== 'string' || typeof payload.email !== 'string') {
      throw new Error('INVALID_TOKEN_PAYLOAD');
    }
    return { id: payload.sub, email: payload.email };
  }

  createRefreshToken(): { token: string; expiresAt: Date } {
    const token = randomBytes(48).toString('hex');
    const expiresAt = new Date(Date.now() + this.refreshTtlDays * 24 * 60 * 60 * 1000);
    return { token, expiresAt };
  }

  hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }
}
