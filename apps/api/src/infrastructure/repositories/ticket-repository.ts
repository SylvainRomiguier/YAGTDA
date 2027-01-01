import { and, eq, sql } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';

import type { TicketCreateData, TicketRepository } from '../../application/ticket-ports.js';
import type { TicketFilters } from '@yagtda/shared';

import type { Ticket } from '../../domain/ticket.js';
import * as schema from '../db/schema.js';
import { tickets } from '../db/schema.js';

function toTicket(row: typeof tickets.$inferSelect): Ticket {
  return {
    id: row.id,
    projectId: row.projectId,
    number: row.number,
    title: row.title,
    description: row.description,
    type: row.type,
    status: row.status,
    priority: row.priority,
    estimateHours: row.estimateHours,
    assigneeId: row.assigneeId,
    epicId: row.epicId,
    sprintId: row.sprintId,
    position: row.position,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

const MAX_CREATE_ATTEMPTS = 5;

/** Postgres unique-violation SQLSTATE. */
function isUniqueViolation(error: unknown): boolean {
  return typeof error === 'object' && error !== null && (error as { code?: string }).code === '23505';
}

export class DrizzleTicketRepository implements TicketRepository {
  constructor(private readonly db: NodePgDatabase<typeof schema>) {}

  async findById(id: string): Promise<Ticket | null> {
    const rows = await this.db.select().from(tickets).where(eq(tickets.id, id)).limit(1);
    return rows[0] ? toTicket(rows[0]) : null;
  }

  async listByProject(projectId: string, filters: TicketFilters): Promise<Ticket[]> {
    const conditions = [eq(tickets.projectId, projectId)];
    if (filters.status) conditions.push(eq(tickets.status, filters.status));
    if (filters.assignee) conditions.push(eq(tickets.assigneeId, filters.assignee));
    if (filters.epic) conditions.push(eq(tickets.epicId, filters.epic));
    if (filters.sprint) conditions.push(eq(tickets.sprintId, filters.sprint));
    const rows = await this.db
      .select()
      .from(tickets)
      .where(and(...conditions))
      .orderBy(tickets.position);
    return rows.map(toTicket);
  }

  async create(data: TicketCreateData): Promise<Ticket> {
    // Per-project number + bottom-of-column position, assigned atomically.
    // Concurrent creators can compute the same max+1; the unique
    // (project_id, number) constraint rejects the loser, which we retry.
    for (let attempt = 1; ; attempt++) {
      try {
        return await this.db.transaction(async (tx) => {
          const [agg] = await tx
            .select({
              maxNumber: sql<number>`coalesce(max(${tickets.number}), 0)`,
              maxPosition: sql<number>`coalesce(max(${tickets.position}), 0)`,
            })
            .from(tickets)
            .where(eq(tickets.projectId, data.projectId));
          const rows = await tx
            .insert(tickets)
            .values({
              ...data,
              number: (agg?.maxNumber ?? 0) + 1,
              position: (agg?.maxPosition ?? 0) + 1,
            })
            .returning();
          return toTicket(rows[0]!);
        });
      } catch (error) {
        if (isUniqueViolation(error) && attempt < MAX_CREATE_ATTEMPTS) continue;
        throw error;
      }
    }
  }

  async update(id: string, data: Partial<Omit<Ticket, 'id' | 'projectId' | 'number' | 'createdAt'>>): Promise<Ticket> {
    const rows = await this.db
      .update(tickets)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(tickets.id, id))
      .returning();
    return toTicket(rows[0]!);
  }

  async delete(id: string): Promise<void> {
    await this.db.delete(tickets).where(eq(tickets.id, id));
  }
}
