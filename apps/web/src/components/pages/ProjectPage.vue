<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import type { CreateTicketInput, CrewMemberPublic, ProjectPublic } from '@yagtda/shared';

import * as projectsApi from '../../api/projects.js';
import * as crewsApi from '../../api/crews.js';
import { useTicketsStore } from '../../stores/tickets.js';
import TicketRow from '../molecules/TicketRow.vue';
import TicketCreateDialog from '../organisms/TicketCreateDialog.vue';

const route = useRoute();
const router = useRouter();
const tickets = useTicketsStore();

const project = ref<ProjectPublic | null>(null);
const members = ref<CrewMemberPublic[]>([]);
const dialog = ref(false);

onMounted(async () => {
  const id = route.params.id as string;
  project.value = await projectsApi.getProject(id).catch(() => null);
  if (!project.value) return;
  await Promise.all([
    tickets.load(id),
    crewsApi.listMembers(project.value.crewId).then((m) => (members.value = m)).catch(() => undefined),
  ]);
});

async function onCreate(input: CreateTicketInput) {
  await tickets.create(input);
}
</script>

<template>
  <v-container
    v-if="project"
    max-width="960"
  >
    <div class="d-flex align-center mb-4">
      <h1 class="text-h4">
        <v-avatar
          :color="project.color ?? 'grey'"
          size="16"
          class="mr-2"
        />
        {{ project.name }}
      </h1>
      <v-spacer />
      <v-btn
        variant="outlined"
        prepend-icon="mdi-view-column"
        class="mr-2"
        @click="router.push(`/projects/${project.id}/board`)"
      >
        Board
      </v-btn>
      <v-btn
        color="primary"
        prepend-icon="mdi-plus"
        @click="dialog = true"
      >
        New ticket
      </v-btn>
    </div>

    <p
      v-if="project.description"
      class="text-medium-emphasis mb-4"
    >
      {{ project.description }}
    </p>

    <v-card>
      <v-card-title class="d-flex align-center">
        Tickets
        <v-spacer />
        <v-chip size="small">
          {{ tickets.tickets.length }}
        </v-chip>
      </v-card-title>
      <v-divider />
      <v-list v-if="tickets.tickets.length > 0">
        <TicketRow
          v-for="ticket in tickets.tickets"
          :key="ticket.id"
          :ticket="ticket"
        />
      </v-list>
      <div
        v-else
        class="text-center py-8 text-medium-emphasis"
      >
        No tickets yet — create the first one.
      </div>
    </v-card>

    <TicketCreateDialog
      v-model="dialog"
      :members="members"
      @create="onCreate"
    />
  </v-container>
</template>
