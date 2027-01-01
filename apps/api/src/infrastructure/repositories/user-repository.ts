import { eq, inArray } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';

import type { User } from '../../domain/user.js';
import type { UserRepository } from '../../application/ports.js';
import * as schema from '../db/schema.js';
import { users } from '../db/schema.js';

type Db = NodePgDatabase<typeof schema>;

function toDomain(row: typeof users.$inferSelect): User {
  return {
    id: row.id,
    email: row.email,
    passwordHash: row.passwordHash,
    displayName: row.displayName,
    createdAt: row.createdAt,
  };
}

export class DrizzleUserRepository implements UserRepository {
  constructor(private readonly db: Db) {}

  async findByEmail(email: string): Promise<User | null> {
    const row = await this.db.query.users.findFirst({ where: eq(users.email, email) });
    return row ? toDomain(row) : null;
  }

  async findById(id: string): Promise<User | null> {
    const row = await this.db.query.users.findFirst({ where: eq(users.id, id) });
    return row ? toDomain(row) : null;
  }

  async findByIds(ids: string[]): Promise<User[]> {
    if (ids.length === 0) return [];
    const rows = await this.db.select().from(users).where(inArray(users.id, ids));
    return rows.map(toDomain);
  }

  async create(data: { email: string; passwordHash: string; displayName: string }): Promise<User> {
    const [row] = await this.db.insert(users).values(data).returning();
    if (!row) throw new Error('INSERT_FAILED');
    return toDomain(row);
  }
}
