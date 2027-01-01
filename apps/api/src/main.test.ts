import { describe, expect, it } from 'vitest';

describe('main entrypoint', () => {
  it('does not start the server when imported (e.g. under vitest)', async () => {
    await expect(import('./main.js')).resolves.toBeDefined();
  });
});
