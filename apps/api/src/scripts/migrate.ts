import { config as loadEnv } from 'dotenv';
import { existsSync } from 'node:fs';
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import pg from 'pg';

import { parseEnv } from '../config/env.js';

loadEnv({ path: new URL('../../../../.env', import.meta.url) });

const env = parseEnv();
const client = new pg.Client({ connectionString: env.DATABASE_URL });
await client.connect();

const migrationsFolder = new URL('../../drizzle', import.meta.url).pathname;
if (!existsSync(migrationsFolder)) {
  await client.end();
  console.log('No migrations yet — nothing to apply.');
} else {
  const db = drizzle(client);
  await migrate(db, { migrationsFolder });
  await client.end();
  console.log('Migrations applied.');
}
