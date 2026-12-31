import { config as loadEnv } from 'dotenv';
import { existsSync } from 'node:fs';
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';

import { parseEnv } from '../config/env.js';
import * as schema from '../infrastructure/db/schema.js';

loadEnv({ path: new URL('../../../../.env', import.meta.url) });

const env = parseEnv();
const migrationsFolder = new URL('../../drizzle', import.meta.url).pathname;

if (!existsSync(migrationsFolder)) {
  console.log('No migrations yet — nothing to apply.');
} else {
  const db = drizzle(env.DATABASE_URL, { schema });
  await migrate(db, { migrationsFolder });
  console.log('Migrations applied.');
  process.exit(0);
}
