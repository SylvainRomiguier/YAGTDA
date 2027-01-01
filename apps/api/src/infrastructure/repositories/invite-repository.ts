import { eq } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';

import type { InviteRepository } from '../../application/invite-ports.js';
import type { Invite } from '../../domain/invite.js';
import * as schema from '../db/schema.js';
import { invites } from '../db/schema.js';

function toInvite(row: typeof invites.$inferSelect): Invite {
  return {
    id: row.id,
    crewId: row.crewId,
    email: row.email,
    token: row.token,
    expiresAt: row.expiresAt,
    createdAt: row.createdAt,
  };
}

export class DrizzleInviteRepository implements InviteRepository {
  constructor(private readonly db: NodePgDatabase<typeof schema>) {}

  async findByToken(token: string): Promise<Invite | null> {
    const rows = await this.db.select().from(invites).where(eq(invites.token, token)).limit(1);
    return rows[0] ? toInvite(rows[0]) : null;
  }

  async listByCrew(crewId: string): Promise<Invite[]> {
    const rows = await this.db.select().from(invites).where(eq(invites.crewId, crewId));
    return rows.map(toInvite);
  }

  async create(crewId: string, email: string, token: string, expiresAt: Date): Promise<Invite> {
    const rows = await this.db
      .insert(invites)
      .values({ crewId, email, token, expiresAt })
      .returning();
    return toInvite(rows[0]!);
  }

  async delete(id: string): Promise<void> {
    await this.db.delete(invites).where(eq(invites.id, id));
  }
}
