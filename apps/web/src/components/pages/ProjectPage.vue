<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import type { CreateTicketInput, CrewMemberPublic, EpicPublic, ProjectPublic } from '@yagtda/shared';

import * as projectsApi from '../../api/projects.js';
import * as crewsApi from '../../api/crews.js';
import * as epicsApi from '../../api/epics.js';
import { useTicketsStore } from '../../stores/tickets.js';
import TicketRow from '../molecules/TicketRow.vue';
import TicketCreateDialog from '../organisms/TicketCreateDialog.vue';

const route = useRoute();
const router = useRouter();
const tickets = useTicketsStore();

const project = ref<ProjectPublic | null>(null);
const members = ref<CrewMemberPublic[]>([]);
const epics = ref<EpicPublic[]>([]);
const dialog = ref(false);
const epicDialog = ref(false);
const epicName = ref('');
const epicColor = ref('#22c55e');

const epicById = computed(() => new Map(epics.value.map((e) => [e.id, e])));

onMounted(async () => {
  const id = route.params.id as string;
  project.value = await projectsApi.getProject(id).catch(() => null);
  if (!project.value) return;
  await Promise.all([
    tickets.load(id),
    epicsApi.listEpics(id).then((e) => (epics.value = e)).catch(() => undefined),
    crewsApi.listMembers(project.value.crewId).then((m) => (members.value = m)).catch(() => undefined),
  ]);
});

async function createEpic() {
  if (!project.value || !epicName.value.trim()) return;
  const epic = await epicsApi.createEpic(project.value.id, {
    name: epicName.value.trim(),
    color: epicColor.value,
  });
  epics.value = [...epics.value, epic];
  epicName.value = '';
  epicDialog.value = false;
}

async function removeEpic(id: string) {
  await epicsApi.deleteEpic(id);
  epics.value = epics.value.filter((e) => e.id !== id);
}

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
          :epic-name="epicById.get(ticket.epicId ?? '')?.name ?? null"
          :epic-color="epicById.get(ticket.epicId ?? '')?.color ?? null"
        />
      </v-list>
      <div
        v-else
        class="text-center py-8 text-medium-emphasis"
      >
        No tickets yet — create the first one.
      </div>
    </v-card>

    <v-card class="mt-4">
      <v-card-title class="d-flex align-center">
        Epics
        <v-spacer />
        <v-btn
          size="small"
          variant="text"
          prepend-icon="mdi-plus"
          @click="epicDialog = true"
        >
          New epic
        </v-btn>
      </v-card-title>
      <v-divider />
      <v-chip
        v-for="epic in epics"
        :key="epic.id"
        class="ma-1"
        :color="epic.color ?? 'grey'"
        variant="tonal"
        :append-icon="'mdi-close'"
        @click:append="removeEpic(epic.id)"
      >
        {{ epic.name }}
      </v-chip>
      <div
        v-if="epics.length === 0"
        class="text-body-2 text-medium-emphasis pa-4"
      >
        No epics — group related tickets under one banner.
      </div>
    </v-card>

    <TicketCreateDialog
      v-model="dialog"
      :members="members"
      :epics="epics"
      @create="onCreate"
    />

    <v-dialog
      v-model="epicDialog"
      max-width="420"
    >
      <v-card title="New epic">
        <v-card-text>
          <v-text-field
            v-model="epicName"
            label="Name"
            autofocus
          />
          <v-color-picker
            v-model="epicColor"
            mode="hex"
            hide-mode-switch
            hide-sliders
            hide-inputs
            flat
          />
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn
            variant="text"
            @click="epicDialog = false"
          >
            Cancel
          </v-btn>
          <v-btn
            color="primary"
            @click="createEpic"
          >
            Create
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </v-container>
</template>
