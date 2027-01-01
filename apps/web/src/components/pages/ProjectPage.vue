<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import type { CreateTicketInput, CrewMemberPublic, EpicPublic, ProjectPublic } from '@yagtda/shared';

import * as projectsApi from '../../api/projects.js';
import * as crewsApi from '../../api/crews.js';
import * as epicsApi from '../../api/epics.js';
import { useSprintsStore } from '../../stores/sprints.js';
import TicketDrawer from '../organisms/TicketDrawer.vue';
import { useTicketFilters } from '../../composables/useTicketFilters.js';
import { usePolling } from '../../composables/usePolling.js';
import { useNotifications } from '../../composables/useNotifications.js';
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
const sprints = useSprintsStore();
const sprintDialog = ref(false);
const sprintName = ref('');
const { reportError } = useNotifications();

const epicById = computed(() => new Map(epics.value.map((e) => [e.id, e])));
const drawerTicketId = ref<string | null>(null);
const { filters, active, reset, matches } = useTicketFilters();
const { refreshing, refresh, start } = usePolling(() => tickets.load(route.params.id as string));

async function load(): Promise<void> {
  const id = route.params.id as string;
  project.value = await projectsApi.getProject(id).catch(() => null);
  if (!project.value) return;
  await Promise.all([
    tickets.load(id),
    epicsApi.listEpics(id).then((e) => (epics.value = e)).catch(() => undefined),
    sprints.load(id).catch(() => undefined),
    crewsApi.listMembers(project.value.crewId).then((m) => (members.value = m)).catch(() => undefined),
  ]);
}

onMounted(async () => {
  await load();
  start();
});

// vue-router reuses this component across /projects/:id — reload on switch.
watch(() => route.params.id, () => void load());

async function createEpic() {
  if (!project.value || !epicName.value.trim()) return;
  try {
    const epic = await epicsApi.createEpic(project.value.id, {
      name: epicName.value.trim(),
      color: epicColor.value,
    });
    epics.value = [...epics.value, epic];
    epicName.value = '';
    epicDialog.value = false;
  } catch (error) {
    reportError(error);
  }
}

async function removeEpic(id: string) {
  try {
    await epicsApi.deleteEpic(id);
    epics.value = epics.value.filter((e) => e.id !== id);
  } catch (error) {
    reportError(error);
  }
}

async function createSprint() {
  if (!project.value || !sprintName.value.trim()) return;
  try {
    await sprints.create(project.value.id, { name: sprintName.value.trim() });
    sprintName.value = '';
    sprintDialog.value = false;
  } catch (error) {
    reportError(error);
  }
}

async function onCreate(input: CreateTicketInput) {
  try {
    await tickets.create(input);
  } catch (error) {
    reportError(error);
  }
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
        variant="outlined"
        prepend-icon="mdi-inbox-outline"
        class="mr-2"
        @click="router.push(`/projects/${project.id}/backlog`)"
      >
        Backlog
      </v-btn>
      <v-btn
        icon="mdi-refresh"
        variant="text"
        :loading="refreshing"
        class="mr-2"
        @click="refresh"
      >
        <v-icon>mdi-refresh</v-icon>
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
          v-for="ticket in tickets.tickets.filter(matches)"
          :key="ticket.id"
          :ticket="ticket"
          :epic-name="epicById.get(ticket.epicId ?? '')?.name ?? null"
          :epic-color="epicById.get(ticket.epicId ?? '')?.color ?? null"
          @click="drawerTicketId = ticket.id"
        />
      </v-list>
      <div
        v-else
        class="text-center py-8 text-medium-emphasis"
      >
        No tickets yet — create the first one.
      </div>
    </v-card>

    <v-card class="mb-3 pa-3">
      <div class="d-flex ga-2 align-center">
        <v-text-field
          v-model="filters.q"
          prepend-icon="mdi-magnify"
          placeholder="Search tickets"
          density="comfortable"
          hide-details
          class="flex-1-1"
        />
        <v-select
          v-model="filters.assigneeId"
          :items="members.map((m) => ({ title: m.user.displayName, value: m.user.id }))"
          label="Assignee"
          clearable
          density="comfortable"
          hide-details
          class="flex-1-1"
        />
        <v-select
          v-model="filters.epicId"
          :items="epics.map((e) => ({ title: e.name, value: e.id }))"
          label="Epic"
          clearable
          density="comfortable"
          hide-details
          class="flex-1-1"
        />
        <v-btn
          v-if="active"
          icon="mdi-filter-remove"
          variant="text"
          @click="reset"
        />
      </div>
    </v-card>

    <v-card class="mt-4">
      <v-card-title class="d-flex align-center">
        Sprints
        <v-spacer />
        <v-btn
          size="small"
          variant="text"
          prepend-icon="mdi-plus"
          @click="sprintDialog = true"
        >
          New sprint
        </v-btn>
      </v-card-title>
      <v-divider />
      <v-list v-if="sprints.sprints.length > 0">
        <v-list-item
          v-for="sprint in sprints.sprints"
          :key="sprint.id"
        >
          <v-list-item-title>{{ sprint.name }}</v-list-item-title>
          <v-list-item-subtitle>{{ sprint.status }}</v-list-item-subtitle>
          <template #append>
            <div class="d-flex ga-1">
              <v-btn
                v-if="sprint.status === 'planned'"
                size="small"
                variant="tonal"
                @click="sprints.setStatus(sprint.id, 'active')"
              >
                Activate
              </v-btn>
              <v-btn
                v-if="sprint.status === 'active'"
                size="small"
                variant="tonal"
                @click="sprints.setStatus(sprint.id, 'planned')"
              >
                Pause
              </v-btn>
              <v-btn
                v-if="sprint.status !== 'closed'"
                size="small"
                variant="tonal"
                color="error"
                @click="sprints.setStatus(sprint.id, 'closed')"
              >
                Close
              </v-btn>
            </div>
          </template>
        </v-list-item>
      </v-list>
      <div
        v-else
        class="text-body-2 text-medium-emphasis pa-4"
      >
        No sprints — plan iterations and drag tickets into them.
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

    <TicketDrawer
      v-if="project"
      :project-id="project.id"
      :ticket-id="drawerTicketId"
      :members="members"
      :epics="epics"
      @close="drawerTicketId = null"
      @deleted="drawerTicketId = null"
    />

    <TicketCreateDialog
      v-model="dialog"
      :members="members"
      :epics="epics"
      @create="onCreate"
    />

    <v-dialog
      v-model="sprintDialog"
      max-width="420"
    >
      <v-card title="New sprint">
        <v-card-text>
          <v-text-field
            v-model="sprintName"
            label="Name"
            autofocus
          />
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn
            variant="text"
            @click="sprintDialog = false"
          >
            Cancel
          </v-btn>
          <v-btn
            color="primary"
            @click="createSprint"
          >
            Create
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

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
