import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';

import * as projectsApi from '../api/projects.js';
import { useProjectsStore } from './projects.js';

vi.mock('../api/projects.js');

const project = {
  id: '11111111-1111-4111-8111-111111111111',
  crewId: '22222222-2222-4222-8222-222222222222',
  name: 'Website',
  color: '#3b82f6',
  description: null,
  createdAt: new Date().toISOString(),
};

beforeEach(() => {
  setActivePinia(createPinia());
  vi.resetAllMocks();
});

describe('projects store', () => {
  it('loads projects for a crew', async () => {
    vi.mocked(projectsApi.listProjects).mockResolvedValue([project]);
    const store = useProjectsStore();
    await store.load(project.crewId);
    expect(store.projects).toHaveLength(1);
    expect(store.loaded).toBe(true);
  });

  it('creates and removes projects', async () => {
    vi.mocked(projectsApi.listProjects).mockResolvedValue([]);
    vi.mocked(projectsApi.createProject).mockResolvedValue(project);
    vi.mocked(projectsApi.deleteProject).mockResolvedValue(undefined);
    const store = useProjectsStore();
    await store.load(project.crewId);
    await store.create(project.crewId, { name: 'Website' });
    expect(store.projects).toHaveLength(1);
    await store.remove(project.id);
    expect(store.projects).toHaveLength(0);
  });
});
