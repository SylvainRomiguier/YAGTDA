import { and, eq, isNull, gt } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';

import type { RefreshTokenRepository } from '../../application/ports.js';
import * as schema from '../db/schema.js';
import { refreshTokens } from '../db/schema.js';

type Db = NodePgDatabase<typeof schema>;

export class DrizzleRefreshTokenRepository implements RefreshTokenRepository {
  constructor(private readonly db: Db) {}

  async create(userId: string, tokenHash: string, expiresAt: Date): Promise<void> {
    await this.db
      .insert(refreshTokens)
      .values({ userId, tokenHash, expiresAt });
  }

  async findValidByHash(
    tokenHash: string,
  ): Promise<{ userId: string; expiresAt: Date } | null> {
    const now = new Date();
    const row = await this.db.query.refreshTokens.findFirst({
      where: and(
        eq(refreshTokens.tokenHash, tokenHash),
        isNull(refreshTokens.revokedAt),
        gt(refreshTokens.expiresAt, now),
      ),
    });
    return row ? { userId: row.userId, expiresAt: row.expiresAt } : null;
  }

  async revoke(tokenHash: string): Promise<void> {
    await this.db
      .update(refreshTokens)
      .set({ revokedAt: new Date() })
      .where(eq(refreshTokens.tokenHash, tokenHash));
  }
}
