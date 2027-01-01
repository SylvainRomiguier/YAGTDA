import { defineStore } from 'pinia';
import { ref } from 'vue';
import type { CreateSprintInput, SprintPublic } from '@yagtda/shared';

import * as sprintsApi from '../api/sprints.js';

export const useSprintsStore = defineStore('sprints', () => {
  const sprints = ref<SprintPublic[]>([]);
  const loaded = ref(false);

  const active = ref<SprintPublic | null>(null);

  async function load(projectId: string): Promise<void> {
    sprints.value = await sprintsApi.listSprints(projectId);
    active.value = sprints.value.find((s) => s.status === 'active') ?? null;
    loaded.value = true;
  }

  async function create(projectId: string, input: CreateSprintInput): Promise<SprintPublic> {
    const sprint = await sprintsApi.createSprint(projectId, input);
    sprints.value = [...sprints.value, sprint];
    return sprint;
  }

  async function setStatus(id: string, status: SprintPublic['status']): Promise<void> {
    const updated = await sprintsApi.updateSprint(id, { status });
    sprints.value = sprints.value.map((s) => (s.id === id ? updated : s));
    active.value = sprints.value.find((s) => s.status === 'active') ?? null;
  }

  function $reset(): void {
    sprints.value = [];
    active.value = null;
    loaded.value = false;
  }

  return { sprints, active, loaded, load, create, setStatus, $reset };
});
