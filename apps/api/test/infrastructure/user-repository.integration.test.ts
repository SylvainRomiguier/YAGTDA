import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { DrizzleUserRepository } from '../../src/infrastructure/repositories/user-repository.js';
import * as schema from '../../src/infrastructure/db/schema.js';
import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import pg from 'pg';
import { sql } from 'drizzle-orm';

const runDb = process.env.RUN_DB_TESTS === '1';
const url = process.env.DATABASE_URL;

describe.skipIf(!runDb || !url)('DrizzleUserRepository (integration)', () => {
  let db: NodePgDatabase<typeof schema>;
  let client: pg.Client;
  let repo: DrizzleUserRepository;

  beforeAll(async () => {
    client = new pg.Client({ connectionString: url });
    await client.connect();
    db = drizzle(client, { schema });
    repo = new DrizzleUserRepository(db);
    await db.execute(sql`TRUNCATE refresh_tokens, users CASCADE`);
  });

  afterAll(async () => {
    await client?.end();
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
});
