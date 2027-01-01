import { config as loadEnv } from 'dotenv';
import { pathToFileURL } from 'node:url';

import { createApp } from './app.js';
import { parseEnv } from './config/env.js';

// Repo-root .env is the single source for both compose and api scripts.
loadEnv({ path: new URL('../../../.env', import.meta.url) });

const isEntrypoint =
  process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isEntrypoint) {
  const env = parseEnv();
  const app = await createApp();
  await app.listen({ port: env.PORT, host: '0.0.0.0' });
}
