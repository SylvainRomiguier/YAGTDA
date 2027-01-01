<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import type { CrewMemberPublic, EpicPublic, TicketPublic, TicketStatus } from '@yagtda/shared';

import * as ticketsApi from '../../api/tickets.js';
import { useTicketsStore } from '../../stores/tickets.js';
import { useNotifications } from '../../composables/useNotifications.js';
import PriorityChip from '../atoms/PriorityChip.vue';

const props = defineProps<{
  projectId: string;
  ticketId: string | null;
  members: CrewMemberPublic[];
  epics: EpicPublic[];
}>();
const emit = defineEmits<{ close: []; deleted: [string] }>();

const tickets = useTicketsStore();
const { reportError } = useNotifications();

const ticket = computed(() => tickets.tickets.find((t) => t.id === props.ticketId) ?? null);

const title = ref('');
const description = ref('');
const type = ref<TicketPublic['type']>('task');
const priority = ref<TicketPublic['priority']>('medium');
const status = ref<TicketStatus>('todo');
const assigneeId = ref<string | null>(null);
const epicId = ref<string | null>(null);
const estimate = ref<number | string | null>(null);
const saving = ref(false);

// Hydrate only when the opened ticket changes — watching the ticket object
// would let the 15 s poll clobber unsaved edits mid-typing.
watch(
  () => props.ticketId,
  (id) => {
    const t = id ? (tickets.tickets.find((x) => x.id === id) ?? null) : null;
    if (!t) return;
    title.value = t.title;
    description.value = t.description ?? '';
    type.value = t.type;
    priority.value = t.priority;
    status.value = t.status;
    assigneeId.value = t.assigneeId;
    epicId.value = t.epicId;
    estimate.value = t.estimateHours;
  },
  { immediate: true },
);

/** v-text-field type=number yields strings; empty/NaN means "no estimate". */
function toHours(value: number | string | null): number | null {
  if (value === null || value === '') return null;
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : null;
}

const numberLabel = computed(() => (ticket.value ? `#${ticket.value.number}` : ''));

const STATUSES: { value: TicketStatus; label: string; icon: string }[] = [
  { value: 'backlog', label: 'Backlog', icon: 'mdi-inbox-outline' },
  { value: 'todo', label: 'To do', icon: 'mdi-checkbox-blank-circle-outline' },
  { value: 'in_progress', label: 'In progress', icon: 'mdi-play-circle-outline' },
  { value: 'done', label: 'Done', icon: 'mdi-check-circle-outline' },
];

async function save(): Promise<void> {
  if (!ticket.value || !title.value.trim()) return;
  saving.value = true;
  try {
    // One PATCH: two sequential calls could half-apply the edit.
    await ticketsApi.updateTicket(ticket.value.id, {
      title: title.value.trim(),
      description: description.value || null,
      type: type.value,
      priority: priority.value,
      status: status.value,
      assigneeId: assigneeId.value,
      epicId: epicId.value,
      estimateHours: toHours(estimate.value),
    });
    await tickets.load(props.projectId);
    emit('close');
  } catch (error) {
    reportError(error);
  } finally {
    saving.value = false;
  }
}

async function remove(): Promise<void> {
  if (!ticket.value) return;
  try {
    await tickets.remove(ticket.value.id);
    emit('deleted', ticket.value.id);
    emit('close');
  } catch (error) {
    reportError(error);
  }
}
</script>

<template>
  <v-navigation-drawer
    :model-value="Boolean(ticketId)"
    location="right"
    width="480"
    temporary
    @update:model-value="emit('close')"
  >
    <div
      v-if="ticket"
      class="pa-4"
    >
      <div class="d-flex align-center mb-2">
        <span class="text-caption text-medium-emphasis">{{ numberLabel }}</span>
        <v-spacer />
        <v-btn
          icon="mdi-close"
          size="small"
          variant="text"
          @click="emit('close')"
        />
      </div>

      <v-text-field
        v-model="title"
        label="Title"
        density="comfortable"
        hide-details
        class="mb-3"
      />

      <v-textarea
        v-model="description"
        label="Description"
        density="comfortable"
        rows="4"
        hide-details
        class="mb-3"
      />

      <div class="d-flex ga-2 mb-3">
        <v-select
          v-model="type"
          :items="['task', 'bug', 'story']"
          label="Type"
          density="comfortable"
          hide-details
          class="flex-1-1"
        />
        <v-select
          v-model="priority"
          :items="['low', 'medium', 'high', 'urgent']"
          label="Priority"
          density="comfortable"
          hide-details
          class="flex-1-1"
        >
          <template #selection="{ item }">
            <PriorityChip :priority="item.value" />
          </template>
        </v-select>
      </div>

      <div class="text-caption text-medium-emphasis mb-1">
        Status
      </div>
      <v-btn-toggle
        v-model="status"
        mandatory
        divided
        density="comfortable"
        class="mb-3 w-100"
      >
        <v-btn
          v-for="s in STATUSES"
          :key="s.value"
          :value="s.value"
          size="small"
          class="flex-1-1"
        >
          <v-icon
            :icon="s.icon"
            size="small"
            class="mr-1"
          />
          {{ s.label }}
        </v-btn>
      </v-btn-toggle>

      <div class="d-flex ga-2 mb-3">
        <v-select
          v-model="assigneeId"
          :items="members.map((m) => ({ title: m.user.displayName, value: m.user.id }))"
          label="Assignee"
          clearable
          density="comfortable"
          hide-details
          class="flex-1-1"
        />
        <v-select
          v-model="epicId"
          :items="epics.map((e) => ({ title: e.name, value: e.id }))"
          label="Epic"
          clearable
          density="comfortable"
          hide-details
          class="flex-1-1"
        />
      </div>

      <v-text-field
        v-model.number="estimate"
        label="Estimate (hours)"
        type="number"
        density="comfortable"
        hide-details
        class="mb-4"
      />

      <div class="d-flex ga-2">
        <v-btn
          color="primary"
          :loading="saving"
          class="flex-1-1"
          @click="save"
        >
          Save
        </v-btn>
        <v-btn
          color="error"
          variant="outlined"
          @click="remove"
        >
          Delete
        </v-btn>
      </div>
    </div>
  </v-navigation-drawer>
</template>
