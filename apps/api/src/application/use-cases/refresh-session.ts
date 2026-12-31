import { InvalidSessionError } from '../../domain/user.js';
import type { RefreshTokenRepository, TokenService, UserRepository } from '../ports.js';
import type { IssuedSession } from '../services/issued-session.js';
import type { SessionIssuer } from '../services/session-issuer.js';

/** Rotates a refresh token: verifies the old one, revokes it, issues a fresh session. */
export class RefreshSession {
  constructor(
    private readonly users: UserRepository,
    private readonly refreshTokens: RefreshTokenRepository,
    private readonly tokens: TokenService,
    private readonly sessionIssuer: SessionIssuer,
  ) {}

  async execute(refreshToken: string): Promise<IssuedSession> {
    const tokenHash = this.tokens.hashToken(refreshToken);
    const record = await this.refreshTokens.findValidByHash(tokenHash);
    if (!record) throw new InvalidSessionError();

    await this.refreshTokens.revoke(tokenHash);
    const user = await this.users.findById(record.userId);
    if (!user) throw new InvalidSessionError();

    return this.sessionIssuer.issue(user);
  }
}
