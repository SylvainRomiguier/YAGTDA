import type { RefreshTokenRepository, TokenService } from '../ports.js';

/**
 * Revokes the presented refresh token so "logout" survives beyond the
 * client: without this, a stolen/replayed cookie stays valid for its TTL.
 * Missing or already-invalid tokens are a no-op (logout is idempotent).
 */
export class LogoutSession {
  constructor(
    private readonly refreshTokens: RefreshTokenRepository,
    private readonly tokens: TokenService,
  ) {}

  async execute(refreshToken: string | undefined): Promise<void> {
    if (!refreshToken) return;
    await this.refreshTokens.revoke(this.tokens.hashToken(refreshToken));
  }
}