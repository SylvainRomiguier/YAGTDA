import { eq } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';

import type { EpicRepository } from '../../application/epic-ports.js';
import type { Epic } from '../../domain/epic.js';
import * as schema from '../db/schema.js';
import { epics } from '../db/schema.js';

function toEpic(row: typeof epics.$inferSelect): Epic {
  return {
    id: row.id,
    projectId: row.projectId,
    name: row.name,
    color: row.color,
    icon: row.icon,
    createdAt: row.createdAt,
  };
}

export class DrizzleEpicRepository implements EpicRepository {
  constructor(private readonly db: NodePgDatabase<typeof schema>) {}

  async findById(id: string): Promise<Epic | null> {
    const rows = await this.db.select().from(epics).where(eq(epics.id, id)).limit(1);
    return rows[0] ? toEpic(rows[0]) : null;
  }

  async listByProject(projectId: string): Promise<Epic[]> {
    const rows = await this.db.select().from(epics).where(eq(epics.projectId, projectId));
    return rows.map(toEpic);
  }

  async create(data: { projectId: string; name: string; color?: string; icon?: string }): Promise<Epic> {
    const rows = await this.db.insert(epics).values(data).returning();
    return toEpic(rows[0]!);
  }

  async update(id: string, data: { name?: string; color?: string; icon?: string }): Promise<Epic> {
    const rows = await this.db.update(epics).set(data).where(eq(epics.id, id)).returning();
    return toEpic(rows[0]!);
  }

  async delete(id: string): Promise<void> {
    await this.db.delete(epics).where(eq(epics.id, id));
  }
}
