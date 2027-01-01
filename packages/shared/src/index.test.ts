import { describe, expect, it } from 'vitest';

import { SHARED_PACKAGE } from './index.js';

describe('@yagtda/shared', () => {
  it('is importable', () => {
    expect(SHARED_PACKAGE).toBe('@yagtda/shared');
  });
});
