<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import { useCrewsStore } from '../../stores/crews.js';
import { ApiError } from '../../api/client.js';
import { useNotifications } from '../../composables/useNotifications.js';

const route = useRoute();
const router = useRouter();
const crews = useCrewsStore();

const createDialog = ref(false);
const newName = ref('');
const joinToken = ref('');
const joinError = ref<string | null>(null);
const { reportError } = useNotifications();

onMounted(async () => {
  await crews.loadCrews().catch(() => undefined);
  // Invite links land here with ?token=*** — join immediately.
  const token = route.query.token;
  if (typeof token === 'string' && token) await join();
});

async function create() {
  if (!newName.value.trim()) return;
  try {
    const crew = await crews.createCrew(newName.value.trim());
    createDialog.value = false;
    newName.value = '';
    await router.push(`/crews/${crew.id}`);
  } catch (error) {
    reportError(error);
  }
}

async function join() {
  const token = joinToken.value.trim() || (typeof route.query.token === 'string' ? route.query.token : '');
  if (!token) return;
  joinError.value = null;
  try {
    const crewId = await crews.joinByToken(token);
    joinToken.value = '';
    await router.push(`/crews/${crewId}`);
  } catch (error) {
    joinError.value =
      error instanceof ApiError ? 'Could not join — check the invite token.' : 'Something went wrong.';
  }
}
</script>

<template>
  <v-container max-width="960">
    <div class="d-flex align-center mb-4">
      <h1 class="text-h4">
        <v-icon
          icon="mdi-account-group"
          class="mr-2"
        />
        Crews
      </h1>
      <v-spacer />
      <v-btn
        color="primary"
        prepend-icon="mdi-plus"
        @click="createDialog = true"
      >
        New crew
      </v-btn>
    </div>

    <v-row>
      <v-col
        v-for="crew in crews.crews"
        :key="crew.id"
        cols="12"
        sm="6"
        md="4"
      >
        <v-card
          hover
          class="crew-card"
          @click="router.push(`/crews/${crew.id}`)"
        >
          <v-card-title>{{ crew.name }}</v-card-title>
          <v-card-subtitle>
            <v-chip
              size="small"
              :color="crew.myRole === 'admin' ? 'deep-purple' : 'grey'"
              variant="tonal"
            >
              {{ crew.myRole }}
            </v-chip>
          </v-card-subtitle>
        </v-card>
      </v-col>
      <v-col
        v-if="crews.crews.length === 0"
        cols="12"
      >
        <v-card
          variant="outlined"
          class="text-center py-8"
        >
          <v-icon
            size="48"
            class="mb-2"
          >
            mdi-account-group
          </v-icon>
          <div class="text-h6">
            No crews yet
          </div>
          <div class="text-body-2 text-medium-emphasis">
            Create one, or join with an invite token below.
          </div>
        </v-card>
      </v-col>
    </v-row>

    <v-card
      variant="outlined"
      class="mt-6"
      max-width="560"
    >
      <v-card-title class="text-subtitle-1">
        Join a crew
      </v-card-title>
      <v-card-text class="d-flex ga-2">
        <v-text-field
          v-model="joinToken"
          label="Invite token"
          hide-details
          @keydown.enter="join"
        />
        <v-btn
          color="primary"
          :disabled="!joinToken"
          @click="join"
        >
          Join
        </v-btn>
      </v-card-text>
      <v-card-text
        v-if="joinError"
        class="text-error pt-0"
      >
        {{ joinError }}
      </v-card-text>
    </v-card>

    <v-dialog
      v-model="createDialog"
      max-width="440"
    >
      <v-card title="New crew">
        <v-card-text>
          <v-text-field
            v-model="newName"
            label="Crew name"
            autofocus
            @keydown.enter="create"
          />
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn
            variant="text"
            @click="createDialog = false"
          >
            Cancel
          </v-btn>
          <v-btn
            color="primary"
            @click="create"
          >
            Create
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </v-container>
</template>
