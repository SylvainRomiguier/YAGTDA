import { defineStore } from 'pinia';
import { ref } from 'vue';
import type { ProjectPublic } from '@yagtda/shared';

import * as projectsApi from '../api/projects.js';

export const useProjectsStore = defineStore('projects', () => {
  const projects = ref<ProjectPublic[]>([]);
  const loaded = ref(false);
  const busy = ref(false);

  async function load(crewId: string): Promise<void> {
    busy.value = true;
    try {
      projects.value = await projectsApi.listProjects(crewId);
      loaded.value = true;
    } finally {
      busy.value = false;
    }
  }

  async function create(crewId: string, input: { name: string; color?: string; description?: string }): Promise<ProjectPublic> {
    const project = await projectsApi.createProject(crewId, input);
    projects.value = [...projects.value, project];
    return project;
  }

  async function remove(id: string): Promise<void> {
    await projectsApi.deleteProject(id);
    projects.value = projects.value.filter((p) => p.id !== id);
  }

  function $reset(): void {
    projects.value = [];
    loaded.value = false;
  }

  return { projects, loaded, busy, load, create, remove, $reset };
});
