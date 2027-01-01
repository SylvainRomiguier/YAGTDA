import {
  createSprintSchema,
  sprintPublicSchema,
  updateSprintSchema,
  type CreateSprintInput,
  type SprintPublic,
  type UpdateSprintInput,
} from '@yagtda/shared';
import { z } from 'zod';

import { apiFetch } from './client.js';

export function listSprints(projectId: string): Promise<SprintPublic[]> {
  return apiFetch<{ sprints: SprintPublic[] }>(`/projects/${projectId}/sprints`, {
    schema: z.object({ sprints: z.array(sprintPublicSchema) }),
  }).then((r) => r.sprints);
}

export function createSprint(projectId: string, input: CreateSprintInput): Promise<SprintPublic> {
  return apiFetch(`/projects/${projectId}/sprints`, {
    method: 'POST',
    body: createSprintSchema.parse(input),
    schema: sprintPublicSchema,
  });
}

export function updateSprint(id: string, input: UpdateSprintInput): Promise<SprintPublic> {
  return apiFetch(`/sprints/${id}`, {
    method: 'PATCH',
    body: updateSprintSchema.parse(input),
    schema: sprintPublicSchema,
  });
}
