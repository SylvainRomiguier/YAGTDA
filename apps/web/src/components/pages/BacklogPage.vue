<script setup lang="ts">
import { onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { VueDraggable, type DraggableEvent } from 'vue-draggable-plus';
import type { ProjectPublic, SprintPublic, TicketPublic } from '@yagtda/shared';

import * as projectsApi from '../../api/projects.js';
import { useTicketsStore } from '../../stores/tickets.js';
import { useSprintsStore } from '../../stores/sprints.js';
import TicketCard from '../molecules/TicketCard.vue';

const route = useRoute();
const router = useRouter();
const tickets = useTicketsStore();
const sprints = useSprintsStore();

const project = ref<ProjectPublic | null>(null);

const backlogList = ref<TicketPublic[]>([]);
const sprintLists = ref<Record<string, TicketPublic[]>>({});

// tickets.load and sprints.load race (Promise.all in load()); sync must run
// whenever EITHER store updates, or a sprint column computed before the
// sprints response arrives stays stuck empty.
function syncLists(): void {
  const all = tickets.tickets;
  backlogList.value = all.filter((t) => !t.sprintId).sort((a, b) => a.position - b.position);
  const lists: Record<string, TicketPublic[]> = {};
  for (const s of sprints.sprints) {
    lists[s.id] = all.filter((t) => t.sprintId === s.id).sort((a, b) => a.position - b.position);
  }
  sprintLists.value = lists;
}

watch(() => tickets.tickets, syncLists, { deep: true, immediate: true });
watch(() => sprints.sprints, syncLists);

const openSprints = ref<SprintPublic[]>([]);

async function onDrop(sprintId: string | null, event: DraggableEvent<TicketPublic>): Promise<void> {
  try {
    await tickets.assignSprintLocal(event.data.id, sprintId);
  } catch {
    // server rejected: revert and resync (resync failure heals on next load)
    const id = route.params.id;
    if (typeof id === 'string') {
      await tickets.load(id).catch(() => undefined);
    }
  }
}

async function load(): Promise<void> {
  const id = route.params.id as string;
  project.value = await projectsApi.getProject(id).catch(() => null);
  if (!project.value) {
    await router.push('/crews');
    return;
  }
  await Promise.all([tickets.load(id), sprints.load(id)]);
  openSprints.value = sprints.sprints.filter((s) => s.status !== 'closed');
}

onMounted(load);

// vue-router reuses this component across /projects/:id — reload on switch.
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
        <v-icon
          icon="mdi-inbox-outline"
          class="mr-2"
        />
        {{ project.name }} — Backlog & sprints
      </h1>
      <v-spacer />
      <v-btn
        variant="outlined"
        prepend-icon="mdi-view-column"
        @click="router.push(`/projects/${project.id}/board`)"
      >
        Board
      </v-btn>
    </div>

    <v-row>
      <v-col
        cols="12"
        md="3"
        sm="6"
      >
        <div class="board-column">
          <div class="text-subtitle-2 mb-2">
            Backlog
            <v-chip
              size="x-small"
              class="ml-2"
            >
              {{ backlogList.length }}
            </v-chip>
          </div>
          <!-- vue-draggable-plus renders the DEFAULT slot; items are v-for'd here.
               Use @add (fires once, on drop) — NOT @change, which fires on every
               dragover: mutating the store mid-drag rebuilds these v-model lists
               before sortablejs applies its own add/remove, duplicating cards and
               removing the wrong ticket. -->
          <VueDraggable
            v-model="backlogList"
            group="sprints"
            class="d-flex flex-column ga-2"
            @add="onDrop(null, $event)"
          >
            <TicketCard
              v-for="element in backlogList"
              :key="element.id"
              :ticket="element"
            />
          </VueDraggable>
        </div>
      </v-col>
      <v-col
        v-for="sprint in openSprints"
        :key="sprint.id"
        cols="12"
        md="3"
        sm="6"
      >
        <div class="board-column">
          <div class="text-subtitle-2 mb-2">
            {{ sprint.name }}
            <v-chip
              size="x-small"
              class="ml-2"
              :color="sprint.status === 'active' ? 'info' : 'grey'"
              variant="tonal"
            >
              {{ sprint.status }}
            </v-chip>
          </div>
          <VueDraggable
            v-model="sprintLists[sprint.id]!"
            group="sprints"
            class="d-flex flex-column ga-2"
            @add="onDrop(sprint.id, $event)"
          >
            <TicketCard
              v-for="element in sprintLists[sprint.id]"
              :key="element.id"
              :ticket="element"
            />
          </VueDraggable>
          <div
            v-if="(sprintLists[sprint.id] ?? []).length === 0"
            class="text-center text-medium-emphasis text-caption py-4"
          >
            Empty — drag tickets here
          </div>
        </div>
      </v-col>
    </v-row>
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
