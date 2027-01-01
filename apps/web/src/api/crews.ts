import {
  crewMemberPublicSchema,
  crewWithRoleSchema,
  createCrewSchema,
  invitePublicSchema,
  updateCrewSchema,
  type CreateCrewInput,
  type CrewMemberPublic,
  type CrewWithRole,
  type InvitePublic,
  type UpdateCrewInput,
} from '@yagtda/shared';
import { z } from 'zod';

import { apiFetch } from './client.js';

export function listMyCrews(): Promise<CrewWithRole[]> {
  return apiFetch<{ crews: CrewWithRole[] }>('/crews', {
    schema: z.object({ crews: z.array(crewWithRoleSchema) }),
  }).then((r) => r.crews);
}

export function createCrew(input: CreateCrewInput): Promise<CrewWithRole> {
  return apiFetch('/crews', {
    method: 'POST',
    body: createCrewSchema.parse(input),
    schema: crewWithRoleSchema,
  });
}

export function getCrew(id: string): Promise<CrewWithRole> {
  return apiFetch(`/crews/${id}`, { schema: crewWithRoleSchema });
}

export function updateCrew(id: string, input: UpdateCrewInput): Promise<CrewWithRole> {
  return apiFetch(`/crews/${id}`, {
    method: 'PATCH',
    body: updateCrewSchema.parse(input),
    schema: crewWithRoleSchema,
  });
}

export function deleteCrew(id: string): Promise<void> {
  return apiFetch(`/crews/${id}`, { method: 'DELETE' });
}

export function listMembers(crewId: string): Promise<CrewMemberPublic[]> {
  return apiFetch<{ members: CrewMemberPublic[] }>(`/crews/${crewId}/members`, {
    schema: z.object({ members: z.array(crewMemberPublicSchema) }),
  }).then((r) => r.members);
}

export function removeMember(crewId: string, userId: string): Promise<void> {
  return apiFetch(`/crews/${crewId}/members/${userId}`, { method: 'DELETE' });
}

export function createInvite(crewId: string, email: string): Promise<InvitePublic> {
  return apiFetch(`/crews/${crewId}/invites`, {
    method: 'POST',
    body: { email },
    schema: invitePublicSchema,
  });
}

export function listInvites(crewId: string): Promise<InvitePublic[]> {
  return apiFetch<{ invites: InvitePublic[] }>(`/crews/${crewId}/invites`, {
    schema: z.object({ invites: z.array(invitePublicSchema) }),
  }).then((r) => r.invites);
}

export function acceptInvite(token: string): Promise<{ crewId: string }> {
  return apiFetch('/invites/accept', {
    method: 'POST',
    body: { token },
    schema: z.object({ crewId: z.string().uuid() }),
  });
}
