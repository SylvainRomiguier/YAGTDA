import { and, eq } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';

import type { CrewMemberRepository, CrewRepository } from '../../application/crew-ports.js';
import type { Crew, CrewMembership, CrewRole } from '../../domain/crew.js';
import * as schema from '../db/schema.js';
import { crewMembers, crews } from '../db/schema.js';

function toCrew(row: typeof crews.$inferSelect): Crew {
  return { id: row.id, name: row.name, createdAt: row.createdAt };
}

function toMembership(row: typeof crewMembers.$inferSelect): CrewMembership {
  return { crewId: row.crewId, userId: row.userId, role: row.role, joinedAt: row.joinedAt };
}

export class DrizzleCrewRepository implements CrewRepository {
  constructor(private readonly db: NodePgDatabase<typeof schema>) {}

  async findById(id: string): Promise<Crew | null> {
    const rows = await this.db.select().from(crews).where(eq(crews.id, id)).limit(1);
    return rows[0] ? toCrew(rows[0]) : null;
  }

  async create(name: string): Promise<Crew> {
    const rows = await this.db.insert(crews).values({ name }).returning();
    return toCrew(rows[0]!);
  }

  async update(id: string, name: string): Promise<Crew> {
    const rows = await this.db.update(crews).set({ name }).where(eq(crews.id, id)).returning();
    return toCrew(rows[0]!);
  }

  async delete(id: string): Promise<void> {
    await this.db.delete(crews).where(eq(crews.id, id));
  }
}

export class DrizzleCrewMemberRepository implements CrewMemberRepository {
  constructor(private readonly db: NodePgDatabase<typeof schema>) {}

  async find(crewId: string, userId: string): Promise<CrewMembership | null> {
    const rows = await this.db
      .select()
      .from(crewMembers)
      .where(and(eq(crewMembers.crewId, crewId), eq(crewMembers.userId, userId)))
      .limit(1);
    return rows[0] ? toMembership(rows[0]) : null;
  }

  async listByCrew(crewId: string): Promise<CrewMembership[]> {
    const rows = await this.db.select().from(crewMembers).where(eq(crewMembers.crewId, crewId));
    return rows.map(toMembership);
  }

  async listByUser(userId: string): Promise<CrewMembership[]> {
    const rows = await this.db.select().from(crewMembers).where(eq(crewMembers.userId, userId));
    return rows.map(toMembership);
  }

  async add(crewId: string, userId: string, role: CrewRole): Promise<CrewMembership> {
    const rows = await this.db
      .insert(crewMembers)
      .values({ crewId, userId, role })
      .onConflictDoNothing()
      .returning();
    const row = rows[0];
    if (!row) throw new Error('membership already exists');
    return toMembership(row);
  }

  async remove(crewId: string, userId: string): Promise<void> {
    await this.db
      .delete(crewMembers)
      .where(and(eq(crewMembers.crewId, crewId), eq(crewMembers.userId, userId)));
  }

  async countAdmins(crewId: string): Promise<number> {
    const rows = await this.db.select().from(crewMembers).where(eq(crewMembers.crewId, crewId));
    return rows.filter((m) => m.role === 'admin').length;
  }
}

