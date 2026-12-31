<script setup lang="ts">
import { onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { VueDraggable, type DraggableEvent } from 'vue-draggable-plus';
import type { ProjectPublic, TicketPublic, TicketStatus } from '@yagtda/shared';

import * as projectsApi from '../../api/projects.js';
import { useTicketsStore } from '../../stores/tickets.js';
import { useDragAndDrop } from '../../composables/useDragAndDrop.js';
import TicketCard from '../molecules/TicketCard.vue';

const route = useRoute();
const router = useRouter();
const tickets = useTicketsStore();
const { handleDrop } = useDragAndDrop();

const project = ref<ProjectPublic | null>(null);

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

onMounted(async () => {
  const id = route.params.id as string;
  project.value = await projectsApi.getProject(id).catch(() => null);
  if (!project.value) {
    await router.push('/crews');
    return;
  }
  await tickets.load(id);
});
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
    </div>

    <v-row class="board-row">
      <v-col
        v-for="col in columns"
        :key="col.status"
        cols="12"
        md="3"
        sm="6"
      >
        <div class="board-column">
          <div class="d-flex align-center mb-2">
            <v-icon
              :icon="col.icon"
              :color="col.color"
              size="small"
              class="mr-1"
            />
            <span class="text-subtitle-2">{{ col.label }}</span>
            <v-chip
              size="x-small"
              class="ml-2"
            >
              {{ lists[col.status].length }}
            </v-chip>
          </div>
          <VueDraggable
            v-model="lists[col.status]"
            group="tickets"
            item-key="id"
            class="d-flex flex-column ga-2"
            @change="onChange(col.status, $event)"
          >
            <template #item="{ element }">
              <TicketCard :ticket="element" />
            </template>
          </VueDraggable>
          <div
            v-if="lists[col.status].length === 0"
            class="text-center text-medium-emphasis text-caption py-4"
          >
            Empty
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
