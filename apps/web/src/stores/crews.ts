import { defineStore } from 'pinia';
import { ref } from 'vue';
import type { CrewMemberPublic, CrewWithRole, InvitePublic } from '@yagtda/shared';

import * as crewsApi from '../api/crews.js';

export const useCrewsStore = defineStore('crews', () => {
  const crews = ref<CrewWithRole[]>([]);
  const loaded = ref(false);
  const members = ref<CrewMemberPublic[]>([]);
  const invites = ref<InvitePublic[]>([]);
  const busy = ref(false);
  const error = ref<string | null>(null);

  async function loadCrews(): Promise<void> {
    crews.value = await crewsApi.listMyCrews();
    loaded.value = true;
  }

  async function createCrew(name: string): Promise<CrewWithRole> {
    const crew = await crewsApi.createCrew({ name });
    crews.value = [...crews.value, crew];
    return crew;
  }

  async function loadCrewDetail(crewId: string): Promise<void> {
    busy.value = true;
    error.value = null;
    try {
      const [crewList, memberList, inviteList] = await Promise.all([
        crewsApi.listMyCrews(),
        crewsApi.listMembers(crewId),
        crewsApi.listInvites(crewId).catch(() => [] as InvitePublic[]),
      ]);
      crews.value = crewList;
      members.value = memberList;
      invites.value = inviteList;
    } finally {
      busy.value = false;
    }
  }

  async function invite(email: string, crewId: string): Promise<InvitePublic> {
    const invite = await crewsApi.createInvite(crewId, email);
    invites.value = [...invites.value, invite];
    return invite;
  }

  async function removeMember(crewId: string, userId: string): Promise<void> {
    await crewsApi.removeMember(crewId, userId);
    members.value = members.value.filter((m) => m.user.id !== userId);
  }

  async function joinByToken(token: string): Promise<string> {
    const { crewId } = await crewsApi.acceptInvite(token);
    await loadCrews();
    return crewId;
  }

  function $reset(): void {
    crews.value = [];
    loaded.value = false;
    members.value = [];
    invites.value = [];
    error.value = null;
  }

  return {
    crews,
    loaded,
    members,
    invites,
    busy,
    error,
    loadCrews,
    createCrew,
    loadCrewDetail,
    invite,
    removeMember,
    joinByToken,
    $reset,
  };
});
