import {
  createEpicSchema,
  epicPublicSchema,
  updateEpicSchema,
  type CreateEpicInput,
  type EpicPublic,
  type UpdateEpicInput,
} from '@yagtda/shared';
import { z } from 'zod';

import { apiFetch } from './client.js';

export function listEpics(projectId: string): Promise<EpicPublic[]> {
  return apiFetch<{ epics: EpicPublic[] }>(`/projects/${projectId}/epics`, {
    schema: z.object({ epics: z.array(epicPublicSchema) }),
  }).then((r) => r.epics);
}

export function createEpic(projectId: string, input: CreateEpicInput): Promise<EpicPublic> {
  return apiFetch(`/projects/${projectId}/epics`, {
    method: 'POST',
    body: createEpicSchema.parse(input),
    schema: epicPublicSchema,
  });
}

export function updateEpic(id: string, input: UpdateEpicInput): Promise<EpicPublic> {
  return apiFetch(`/epics/${id}`, {
    method: 'PATCH',
    body: updateEpicSchema.parse(input),
    schema: epicPublicSchema,
  });
}

export function deleteEpic(id: string): Promise<void> {
  return apiFetch(`/epics/${id}`, { method: 'DELETE' });
}
