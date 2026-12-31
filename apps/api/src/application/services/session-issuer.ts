import type { PublicUser } from '@yagtda/shared';

import type { User } from '../../domain/user.js';
import type { RefreshTokenRepository, Session, TokenService } from '../ports.js';

/** Shared session issuance for register/login/refresh (application service, not a use case). */
export class SessionIssuer {
  constructor(
    private readonly tokens: TokenService,
    private readonly refreshTokens: RefreshTokenRepository,
  ) {}

  async issue(user: User): Promise<{ user: PublicUser; session: Session }> {
    const accessToken = await this.tokens.signAccessToken(user);
    const { token, expiresAt } = this.tokens.createRefreshToken();
    await this.refreshTokens.create(user.id, this.tokens.hashToken(token), expiresAt);
    return {
      user: toPublicUser(user),
      session: { accessToken, refreshToken: token, refreshExpiresAt: expiresAt },
    };
  }
}

export function toPublicUser(user: User): PublicUser {
  return {
    id: user.id,
    email: user.email,
    displayName: user.displayName,
    createdAt: user.createdAt.toISOString(),
  };
}
