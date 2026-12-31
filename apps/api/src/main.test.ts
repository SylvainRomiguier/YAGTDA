import { describe, expect, it } from 'vitest';

import { API_NAME } from './main.js';

describe('@yagtda/api', () => {
  it('is importable', () => {
    expect(API_NAME).toBe('@yagtda/api');
  });
});
