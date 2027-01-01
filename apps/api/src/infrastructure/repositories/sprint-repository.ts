import { and, eq } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';

import type { SprintRepository } from '../../application/sprint-ports.js';
import type { Sprint } from '../../domain/sprint.js';
import * as schema from '../db/schema.js';
import { sprints } from '../db/schema.js';

function toSprint(row: typeof sprints.$inferSelect): Sprint {
  return {
    id: row.id,
    projectId: row.projectId,
    name: row.name,
    startsOn: row.startsOn,
    endsOn: row.endsOn,
    status: row.status,
    createdAt: row.createdAt,
  };
}

export class DrizzleSprintRepository implements SprintRepository {
  constructor(private readonly db: NodePgDatabase<typeof schema>) {}

  async findById(id: string): Promise<Sprint | null> {
    const rows = await this.db.select().from(sprints).where(eq(sprints.id, id)).limit(1);
    return rows[0] ? toSprint(rows[0]) : null;
  }

  async listByProject(projectId: string): Promise<Sprint[]> {
    const rows = await this.db.select().from(sprints).where(eq(sprints.projectId, projectId));
    return rows.map(toSprint);
  }

  async findActive(projectId: string): Promise<Sprint | null> {
    const rows = await this.db
      .select()
      .from(sprints)
      .where(and(eq(sprints.projectId, projectId), eq(sprints.status, 'active')))
      .limit(1);
    return rows[0] ? toSprint(rows[0]) : null;
  }

  async create(data: { projectId: string; name: string; startsOn?: string | null; endsOn?: string | null }): Promise<Sprint> {
    const rows = await this.db.insert(sprints).values(data).returning();
    return toSprint(rows[0]!);
  }

  async update(id: string, data: { name?: string; startsOn?: string | null; endsOn?: string | null; status?: Sprint['status'] }): Promise<Sprint> {
    const rows = await this.db.update(sprints).set(data).where(eq(sprints.id, id)).returning();
    return toSprint(rows[0]!);
  }
}
