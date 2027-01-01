import { config as loadEnv } from 'dotenv';
import { defineConfig } from 'drizzle-kit';

// Repo-root .env is the single source for both compose and api scripts.
loadEnv({ path: new URL('../../.env', import.meta.url) });

export default defineConfig({
  dialect: 'postgresql',
  schema: './src/infrastructure/db/schema.ts',
  out: './drizzle',
  dbCredentials: {
    url: process.env.DATABASE_URL ?? 'postgres://yagtda:***@localhost:5432/yagtda',
  },
});
