import { describe, expect, it } from 'vitest';

import { parseEnv } from '../../src/config/env.js';

const base = {
  DATABASE_URL: 'postgres://yagtda:yagtda@localhost:5432/yagtda',
  JWT_SECRET: 'test-secret-0123456789-abcdefghij-klmnop',
};

describe('parseEnv', () => {
  it('parses a valid environment with defaults', () => {
    const env = parseEnv(base);
    expect(env.PORT).toBe(3000);
    expect(env.DATABASE_URL).toBe(base.DATABASE_URL);
  });

  it('rejects a missing DATABASE_URL', () => {
    expect(() => parseEnv({ JWT_SECRET: 'x' })).toThrow();
  });

  it('rejects a too-short JWT_SECRET', () => {
    expect(() => parseEnv({ ...base, JWT_SECRET: 'short' })).toThrow();
  });

  it('rejects a placeholder JWT_SECRET in production', () => {
    expect(() =>
      parseEnv({ ...base, NODE_ENV: 'production', JWT_SECRET: 'change_this_secret_0123456789' }),
    ).toThrow();
    expect(() =>
      parseEnv({ ...base, NODE_ENV: 'production', JWT_SECRET: 'a-real-secret-that-is-long-enough-32' }),
    ).not.toThrow();
  });
});
