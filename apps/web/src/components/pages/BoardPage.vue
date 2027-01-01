<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import type { CrewMemberPublic } from '@yagtda/shared';
import { VueDraggable, type DraggableEvent } from 'vue-draggable-plus';
import type { EpicPublic, ProjectPublic, TicketPublic, TicketStatus } from '@yagtda/shared';

import * as projectsApi from '../../api/projects.js';
import * as epicsApi from '../../api/epics.js';
import { useTicketsStore } from '../../stores/tickets.js';
import { useDragAndDrop } from '../../composables/useDragAndDrop.js';
import TicketCard from '../molecules/TicketCard.vue';
import TicketDrawer from '../organisms/TicketDrawer.vue';
import * as crewsApi from '../../api/crews.js';
import { useTicketFilters } from '../../composables/useTicketFilters.js';
import { usePolling } from '../../composables/usePolling.js';

const route = useRoute();
const router = useRouter();
const tickets = useTicketsStore();
const { handleDrop } = useDragAndDrop();

const project = ref<ProjectPublic | null>(null);
const epics = ref<EpicPublic[]>([]);
const members = ref<CrewMemberPublic[]>([]);
const groupBy = ref<'status' | 'epic'>('status');
const drawerTicketId = ref<string | null>(null);
const { filters, active, reset, matches } = useTicketFilters();
const { refreshing, refresh, start } = usePolling(() => tickets.load(route.params.id as string));

const epicById = computed(() => new Map(epics.value.map((e) => [e.id, e])));

const columns = [
  { status: 'backlog', label: 'Backlog', icon: 'mdi-inbox-outline', color: 'grey' },
  { status: 'todo', label: 'Todo', icon: 'mdi-checkbox-blank-circle-outline', color: 'primary' },
  { status: 'in_progress', label: 'In progress', icon: 'mdi-play-circle-outline', color: 'info' },
  { status: 'done', label: 'Done', icon: 'mdi-check-circle-outline', color: 'success' },
] as const;

/** Local mutable copies for sortablejs; the store stays the source of truth. */
const lists = ref<Record<TicketStatus, TicketPublic[]>>({
  backlog: [],
  todo: [],
  in_progress: [],
  done: [],
});

watch(
  () => tickets.byStatus,
  (grouped) => {
    lists.value = {
      backlog: [...grouped.backlog],
      todo: [...grouped.todo],
      in_progress: [...grouped.in_progress],
      done: [...grouped.done],
    };
  },
  { deep: true, immediate: true },
);

async function onChange(status: TicketStatus, event: DraggableEvent<TicketPublic>): Promise<void> {
  // event.data is the dragged ticket; source-list calls no-op (id not found there).
  await handleDrop(event.data.id, status, lists.value[status]);
}
// NOTE: wired to @add/@update (drop-time events), never @change: sortablejs
// fires `change` on every dragover, so a store update there would rebuild the
// v-model lists mid-drag and sortablejs would then double-apply its add/remove.

interface BoardGroup {
  key: string;
  label: string;
  icon: string;
  color: string;
  tickets: TicketPublic[];
  status?: TicketStatus;
}

const groups = computed<BoardGroup[]>(() => {
  const visible = (list: TicketPublic[]) => list.filter(matches);
  if (groupBy.value === 'status') {
    return columns.map((c) => ({
      key: c.status,
      label: c.label,
      icon: c.icon,
      color: c.color,
      tickets: visible(lists.value[c.status]),
      status: c.status,
    }));
  }
  const all = tickets.tickets.filter(matches);
  const result: BoardGroup[] = epics.value.map((e) => ({
    key: e.id,
    label: e.name,
    icon: e.icon ?? 'mdi-star',
    color: e.color ?? 'grey',
    tickets: all.filter((t) => t.epicId === e.id),
  }));
  result.push({
    key: 'none',
    label: 'No epic',
    icon: 'mdi-minus',
    color: 'grey',
    tickets: all.filter((t) => !t.epicId),
  });
  return result;
});

async function load(): Promise<void> {
  const id = route.params.id as string;
  project.value = await projectsApi.getProject(id).catch(() => null);
  if (!project.value) {
    await router.push('/crews');
    return;
  }
  await Promise.all([
    tickets.load(id),
    epicsApi.listEpics(id).then((e) => (epics.value = e)).catch(() => undefined),
    crewsApi.listMembers(project.value.crewId).then((m) => (members.value = m)).catch(() => undefined),
  ]);
}

onMounted(async () => {
  await load();
  start();
});

// vue-router reuses this component across /projects/:id/board — reload on switch.
watch(() => route.params.id, () => void load());
</script>

<template>
  <v-container
    v-if="project"
    fluid
  >
    <div class="d-flex align-center mb-4">
      <v-btn
        icon="mdi-arrow-left"
        variant="text"
        class="mr-2"
        @click="router.push(`/projects/${project?.id}`)"
      />
      <h1 class="text-h5">
        <v-avatar
          :color="project.color ?? 'grey'"
          size="14"
          class="mr-2"
        />
        {{ project.name }}
        <v-icon
          icon="mdi-view-column"
          class="ml-2"
        />
      </h1>
      <v-spacer />
      <v-btn
        icon="mdi-refresh"
        variant="text"
        :loading="refreshing"
        @click="refresh"
      >
        <v-icon>mdi-refresh</v-icon>
      </v-btn>
    </div>

    <v-card
      v-if="tickets.tickets.length === 0"
      class="mb-3 text-center py-8"
      variant="outlined"
    >
      <v-icon
        icon="mdi-ticket-outline"
        size="48"
        class="mb-2"
      />
      <div class="text-body-1">
        No tickets yet
      </div>
      <div class="text-body-2 text-medium-emphasis">
        Create one from the project page, then drag it across the board.
      </div>
      <v-btn
        class="mt-3"
        variant="tonal"
        @click="router.push(`/projects/${project.id}`)"
      >
        Go to project
      </v-btn>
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

    <div class="d-flex align-center mb-3">
      <span class="text-caption text-medium-emphasis mr-2">Group by</span>
      <v-btn-toggle
        v-model="groupBy"
        mandatory
        density="comfortable"
      >
        <v-btn value="status">
          Status
        </v-btn>
        <v-btn value="epic">
          Epic
        </v-btn>
      </v-btn-toggle>
    </div>

    <v-row class="board-row">
      <v-col
        v-for="group in groups"
        :key="group.key"
        cols="12"
        md="3"
        sm="6"
      >
        <div class="board-column">
          <div class="d-flex align-center mb-2">
            <v-icon
              :icon="group.icon"
              :color="group.color"
              size="small"
              class="mr-1"
            />
            <span class="text-subtitle-2">{{ group.label }}</span>
            <v-chip
              size="x-small"
              class="ml-2"
            >
              {{ group.tickets.length }}
            </v-chip>
          </div>
          <!-- vue-draggable-plus renders the DEFAULT slot; items are v-for'd
               here. Render the FILTERED group so search/assignee/epic filters
               apply; dragging is disabled while filtered (positions would be
               ambiguous against hidden neighbours). -->
          <VueDraggable
            v-if="group.status"
            v-model="lists[group.status]"
            group="tickets"
            :disabled="active"
            class="d-flex flex-column ga-2"
            @add="onChange(group.status!, $event)"
            @update="onChange(group.status!, $event)"
          >
            <TicketCard
              v-for="element in group.tickets"
              :key="element.id"
              :ticket="element"
              :epic-name="epicById.get(element.epicId ?? '')?.name ?? null"
              :epic-color="epicById.get(element.epicId ?? '')?.color ?? null"
              @click="drawerTicketId = element.id"
            />
          </VueDraggable>
          <div
            v-else
            class="d-flex flex-column ga-2"
          >
            <TicketCard
              v-for="ticket in group.tickets"
              :key="ticket.id"
              :ticket="ticket"
              @click="drawerTicketId = ticket.id"
            />
          </div>
          <div
            v-if="group.tickets.length === 0"
            class="text-center text-medium-emphasis text-caption py-4"
          >
            Empty
          </div>
        </div>
      </v-col>
    </v-row>

    <TicketDrawer
      v-if="project"
      :project-id="project.id"
      :ticket-id="drawerTicketId"
      :members="members"
      :epics="epics"
      @close="drawerTicketId = null"
      @deleted="drawerTicketId = null"
    />
  </v-container>
</template>

<style scoped>
.board-column {
  background: rgba(var(--v-theme-on-surface), 0.03);
  border-radius: 8px;
  padding: 12px;
  min-height: 300px;
}
</style>
