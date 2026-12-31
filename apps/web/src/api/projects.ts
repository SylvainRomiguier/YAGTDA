import {
  createProjectSchema,
  projectPublicSchema,
  updateProjectSchema,
  type CreateProjectInput,
  type ProjectPublic,
  type UpdateProjectInput,
} from '@yagtda/shared';
import { z } from 'zod';

import { apiFetch } from './client.js';

export function listProjects(crewId: string): Promise<ProjectPublic[]> {
  return apiFetch<{ projects: ProjectPublic[] }>(`/crews/${crewId}/projects`, {
    schema: z.object({ projects: z.array(projectPublicSchema) }),
  }).then((r) => r.projects);
}

export function createProject(crewId: string, input: CreateProjectInput): Promise<ProjectPublic> {
  return apiFetch(`/crews/${crewId}/projects`, {
    method: 'POST',
    body: createProjectSchema.parse(input),
    schema: projectPublicSchema,
  });
}

export function updateProject(id: string, input: UpdateProjectInput): Promise<ProjectPublic> {
  return apiFetch(`/projects/${id}`, {
    method: 'PATCH',
    body: updateProjectSchema.parse(input),
    schema: projectPublicSchema,
  });
}

export function deleteProject(id: string): Promise<void> {
  return apiFetch(`/projects/${id}`, { method: 'DELETE' });
}

export function getProject(id: string): Promise<ProjectPublic> {
  return apiFetch(`/projects/${id}`, { schema: projectPublicSchema });
}
