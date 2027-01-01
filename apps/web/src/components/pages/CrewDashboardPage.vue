<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import { useAuthStore } from '../../stores/auth.js';
import { useCrewsStore } from '../../stores/crews.js';
import * as crewsApi from '../../api/crews.js';
import MemberRow from '../molecules/MemberRow.vue';
import InviteDialog from '../organisms/InviteDialog.vue';
import { ApiError } from '../../api/client.js';
import { useNotifications } from '../../composables/useNotifications.js';

const route = useRoute();
const router = useRouter();
const auth = useAuthStore();
const crews = useCrewsStore();

const crewId = route.params.id as string;
const inviteDialog = ref(false);
const copiedToken = ref<string | null>(null);
const actionError = ref<string | null>(null);
const renaming = ref(false);
const renameValue = ref('');
const { reportError } = useNotifications();

const crew = computed(() => crews.crews.find((c) => c.id === crewId) ?? null);
const isAdmin = computed(() => crew.value?.myRole === 'admin');

onMounted(() => {
  crews.loadCrewDetail(crewId).catch(() => router.push('/crews'));
});

async function onInvite(email: string) {
  try {
    await crews.invite(email, crewId);
  } catch {
    actionError.value = 'Could not send invite.';
  }
}

async function onRemove(member: { user: { id: string } }) {
  try {
    await crews.removeMember(crewId, member.user.id);
  } catch (error) {
    actionError.value = error instanceof ApiError ? error.message : 'Could not remove member.';
  }
}

async function copyToken(token: string) {
  await navigator.clipboard.writeText(`${location.origin}/crews?token=${token}`);
  copiedToken.value = token;
  setTimeout(() => (copiedToken.value = null), 1500);
}

async function rename() {
  if (!renameValue.value.trim() || !crew.value) return;
  try {
    await crewsApi.updateCrew(crewId, { name: renameValue.value.trim() });
    renaming.value = false;
    await crews.loadCrewDetail(crewId);
  } catch (error) {
    reportError(error);
  }
}

async function removeCrew() {
  try {
    await crewsApi.deleteCrew(crewId);
    await crews.loadCrews();
    await router.push('/crews');
  } catch (error) {
    reportError(error);
  }
}
</script>

<template>
  <v-container
    v-if="crew"
    max-width="860"
  >
    <div class="d-flex align-center mb-4">
      <div>
        <h1 class="text-h4">
          <v-icon
            icon="mdi-account-group"
            class="mr-2"
          />
          {{ crew.name }}
        </h1>
        <div
          v-if="renaming"
          class="d-flex ga-2 mt-2"
        >
          <v-text-field
            v-model="renameValue"
            hide-details
            style="max-width: 320px"
            @keydown.enter="rename"
          />
          <v-btn
            size="small"
            @click="rename"
          >
            Save
          </v-btn>
        </div>
      </div>
      <v-spacer />
      <v-btn
        variant="text"
        prepend-icon="mdi-view-grid"
        class="mr-2"
        @click="router.push(`/crews/${crewId}/projects`)"
      >
        Projects
      </v-btn>
      <template v-if="isAdmin">
        <v-btn
          variant="text"
          icon="mdi-pencil"
          aria-label="Rename crew"
          @click="
            renaming = !renaming;
            renameValue = crew.name;
          "
        />
        <v-btn
          variant="text"
          icon="mdi-trash-can"
          color="error"
          aria-label="Delete crew"
          @click="removeCrew"
        />
      </template>
      <v-btn
        variant="text"
        icon="mdi-arrow-left"
        aria-label="Back to crews"
        @click="router.push('/crews')"
      />
    </div>

    <v-alert
      v-if="actionError"
      type="error"
      class="mb-4"
      @click:close="actionError = null"
    >
      {{ actionError }}
    </v-alert>

    <v-card>
      <v-card-title class="d-flex align-center">
        Members
        <v-spacer />
        <v-btn
          v-if="isAdmin"
          size="small"
          prepend-icon="mdi-send"
          @click="inviteDialog = true"
        >
          Invite
        </v-btn>
      </v-card-title>
      <v-divider />
      <v-list>
        <MemberRow
          v-for="member in crews.members"
          :key="member.user.id"
          :member="member"
          :can-manage="isAdmin && member.user.id !== auth.user?.id"
          @remove="onRemove"
        />
      </v-list>
    </v-card>

    <v-card
      v-if="isAdmin && crews.invites.length > 0"
      class="mt-4"
    >
      <v-card-title>Pending invites</v-card-title>
      <v-list>
        <v-list-item
          v-for="inv in crews.invites"
          :key="inv.id"
        >
          <v-list-item-title>{{ inv.email }}</v-list-item-title>
          <v-list-item-subtitle>
            expires {{ new Date(inv.expiresAt).toLocaleDateString() }}
          </v-list-item-subtitle>
          <template #append>
            <v-btn
              size="small"
              variant="tonal"
              :prepend-icon="copiedToken === inv.token ? 'mdi-check' : 'mdi-content-copy'"
              @click="copyToken(inv.token)"
            >
              {{ copiedToken === inv.token ? 'Copied' : 'Copy link' }}
            </v-btn>
          </template>
        </v-list-item>
      </v-list>
    </v-card>

    <InviteDialog
      v-model="inviteDialog"
      @invite="onInvite"
    />
  </v-container>
</template>
