import { eq } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';

import type { ProjectRepository } from '../../application/project-ports.js';
import type { Project } from '../../domain/project.js';
import * as schema from '../db/schema.js';
import { projects } from '../db/schema.js';

function toProject(row: typeof projects.$inferSelect): Project {
  return {
    id: row.id,
    crewId: row.crewId,
    name: row.name,
    color: row.color,
    description: row.description,
    createdAt: row.createdAt,
  };
}

export class DrizzleProjectRepository implements ProjectRepository {
  constructor(private readonly db: NodePgDatabase<typeof schema>) {}

  async findById(id: string): Promise<Project | null> {
    const rows = await this.db.select().from(projects).where(eq(projects.id, id)).limit(1);
    return rows[0] ? toProject(rows[0]) : null;
  }

  async listByCrew(crewId: string): Promise<Project[]> {
    const rows = await this.db.select().from(projects).where(eq(projects.crewId, crewId));
    return rows.map(toProject);
  }

  async create(data: { crewId: string; name: string; color?: string; description?: string }): Promise<Project> {
    const rows = await this.db.insert(projects).values(data).returning();
    return toProject(rows[0]!);
  }

  async update(id: string, data: { name?: string; color?: string; description?: string }): Promise<Project> {
    const rows = await this.db.update(projects).set(data).where(eq(projects.id, id)).returning();
    return toProject(rows[0]!);
  }

  async delete(id: string): Promise<void> {
    await this.db.delete(projects).where(eq(projects.id, id));
  }
}
