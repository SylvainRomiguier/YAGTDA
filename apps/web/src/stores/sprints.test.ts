import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';

import * as sprintsApi from '../api/sprints.js';
import { useSprintsStore } from './sprints.js';

vi.mock('../api/sprints.js');

const projectId = '11111111-1111-4111-8111-111111111111';

const planned = {
  id: '22222222-2222-4222-8222-222222222222',
  projectId,
  name: 'Sprint 1',
  startsOn: null,
  endsOn: null,
  status: 'planned' as const,
  createdAt: new Date().toISOString(),
};

beforeEach(() => {
  setActivePinia(createPinia());
  vi.resetAllMocks();
});

describe('sprints store', () => {
  it('loads sprints and tracks the active one', async () => {
    vi.mocked(sprintsApi.listSprints).mockResolvedValue([
      planned,
      { ...planned, id: '33333333-3333-4333-8333-333333333333', status: 'active' },
    ]);
    const store = useSprintsStore();
    await store.load(projectId);
    expect(store.sprints).toHaveLength(2);
    expect(store.active?.name).toBe('Sprint 1');
  });

  it('creates and activates', async () => {
    vi.mocked(sprintsApi.listSprints).mockResolvedValue([]);
    vi.mocked(sprintsApi.createSprint).mockResolvedValue(planned);
    vi.mocked(sprintsApi.updateSprint).mockResolvedValue({ ...planned, status: 'active' });
    const store = useSprintsStore();
    await store.load(projectId);
    await store.create(projectId, { name: 'Sprint 1' });
    expect(store.sprints).toHaveLength(1);
    await store.setStatus(planned.id, 'active');
    expect(store.active?.id).toBe(planned.id);
  });
});
