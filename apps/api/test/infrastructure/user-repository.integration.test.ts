import { config as loadEnv } from 'dotenv';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { fileURLToPath } from 'node:url';

// vitest does not read .env — load the repo-root file like the runtime does
loadEnv({ path: new URL('../../../../.env', import.meta.url) });

import { DrizzleUserRepository } from '../../src/infrastructure/repositories/user-repository.js';
import { DrizzleTicketRepository } from '../../src/infrastructure/repositories/ticket-repository.js';
import * as schema from '../../src/infrastructure/db/schema.js';
import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import pg from 'pg';

/**
 * Integration tests NEVER touch the dev/prod database: they create an
 * ephemeral database on the same server, migrate it, and drop it at the end.
 */
const runDb = process.env.RUN_DB_TESTS === '1';
const baseUrl = process.env.DATABASE_URL;
const dbName = `yagtda_test_${process.pid}`;

describe.skipIf(!runDb || !baseUrl)('DrizzleUserRepository (integration, ephemeral db)', () => {
  let admin: pg.Client;
  let pool: pg.Pool;
  let db: NodePgDatabase<typeof schema>;
  let repo: DrizzleUserRepository;

  beforeAll(async () => {
    const url = new URL(baseUrl!);
    admin = new pg.Client({ connectionString: baseUrl });
    await admin.connect();
    await admin.query(`CREATE DATABASE "${dbName}"`);

    url.pathname = `/${dbName}`;
    // Explicit pool so afterAll can close it before the forced drop —
    // otherwise DROP ... WITH (FORCE) surfaces as an unhandled pg error.
    pool = new pg.Pool({ connectionString: url.toString(), max: 3 });
    db = drizzle(pool, { schema });
    await migrate(db, {
      migrationsFolder: fileURLToPath(new URL('../../drizzle', import.meta.url)),
    });
    repo = new DrizzleUserRepository(db);
  });

  afterAll(async () => {
    await pool.end();
    await admin.query(`DROP DATABASE IF EXISTS "${dbName}" WITH (FORCE)`);
    await admin.end();
  });

  it('numbers tickets per project and orders by position', async () => {
    const user = await repo.create({ email: `num-${Date.now()}@example.com`, passwordHash: 'h', displayName: 'Num' });
    const crew = await db.insert(schema.crews).values({ name: 'C' }).returning();
    const project = await db.insert(schema.projects).values({ crewId: crew[0]!.id, name: 'P' }).returning();
    const repo2 = new DrizzleTicketRepository(db);

    const t1 = await repo2.create({ projectId: project[0]!.id, title: 'A', type: 'task', status: 'backlog', priority: 'medium' });
    const t2 = await repo2.create({ projectId: project[0]!.id, title: 'B', type: 'task', status: 'backlog', priority: 'medium' });
    expect(t1.number).toBe(1);
    expect(t2.number).toBe(2);
    expect(t2.position).toBeGreaterThan(t1.position);

    const list = await repo2.listByProject(project[0]!.id, {});
    expect(list.map((t) => t.number)).toEqual([1, 2]);
    void user;
  });

  it('creates and finds a user by email and id', async () => {
    const email = `it-${Date.now()}@example.com`;
    const created = await repo.create({ email, passwordHash: 'h', displayName: 'IT' });
    expect(created.id).toBeTruthy();

    const byEmail = await repo.findByEmail(email);
    expect(byEmail?.id).toBe(created.id);

    const byId = await repo.findById(created.id);
    expect(byId?.displayName).toBe('IT');

    expect(await repo.findByEmail('nobody@example.com')).toBeNull();
  });

  it('rejects duplicate per-project ticket numbers at the database level', async () => {
    const crew = await db.insert(schema.crews).values({ name: 'U' }).returning();
    const project = await db
      .insert(schema.projects)
      .values({ crewId: crew[0]!.id, name: 'P' })
      .returning();
    const base = { projectId: project[0]!.id, title: 'T', type: 'task' as const, status: 'todo' as const, priority: 'medium' as const };
    await db.insert(schema.tickets).values({ ...base, number: 1 });
    await expect(db.insert(schema.tickets).values({ ...base, number: 1 })).rejects.toMatchObject({ code: '23505' });
  });
});
