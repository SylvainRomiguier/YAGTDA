<script setup lang="ts">
import { computed, ref } from 'vue';
import type { CreateTicketInput, CrewMemberPublic } from '@yagtda/shared';

defineProps<{
  members: CrewMemberPublic[];
  epics?: { id: string; name: string }[];
}>();
const emit = defineEmits<{ create: [input: CreateTicketInput] }>();
const model = defineModel<boolean>();

const title = ref('');
const description = ref('');
const type = ref<CreateTicketInput['type']>('task');
const priority = ref<CreateTicketInput['priority']>('medium');
const status = ref<CreateTicketInput['status']>('todo');
const estimate = ref<number | string | null>(null);
const assigneeId = ref<string | null>(null);
const epicId = ref<string | null>(null);
const invalid = ref(false);

/** v-text-field type=number yields strings; empty/NaN means "no estimate". */
function toHours(value: number | string | null): number | null {
  if (value === null || value === '') return null;
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : null;
}

const types = [
  { value: 'task', label: 'Task', icon: 'mdi-checkbox-blank-circle-outline' },
  { value: 'bug', label: 'Bug', icon: 'mdi-bug' },
  { value: 'story', label: 'Story', icon: 'mdi-book-open-page-variant' },
] as const;

const canSubmit = computed(() => title.value.trim().length > 0);

function submit() {
  if (!canSubmit.value) {
    invalid.value = true;
    return;
  }
  emit('create', {
    title: title.value.trim(),
    description: description.value.trim() || undefined,
    type: type.value,
    priority: priority.value,
    status: status.value,
    estimateHours: toHours(estimate.value),
    assigneeId: assigneeId.value,
    epicId: epicId.value,
  });
  title.value = '';
  description.value = '';
  estimate.value = null;
  assigneeId.value = null;
  epicId.value = null;
  invalid.value = false;
  model.value = false;
}
</script>

<template>
  <v-dialog
    v-model="model"
    max-width="560"
  >
    <v-card title="New ticket">
      <v-card-text>
        <v-text-field
          v-model="title"
          label="Title"
          :error-messages="invalid ? ['Title is required'] : []"
          autofocus
          @keydown.enter="submit"
        />
        <v-text-field
          v-model="description"
          label="Description"
          textarea
          rows="2"
        />
        <div class="d-flex ga-2 mb-2">
          <v-btn-toggle
            v-model="type"
            mandatory
            density="comfortable"
          >
            <v-btn
              v-for="t in types"
              :key="t.value"
              :value="t.value"
              :prepend-icon="t.icon"
              size="small"
            >
              {{ t.label }}
            </v-btn>
          </v-btn-toggle>
        </div>
        <div class="d-flex ga-3">
          <v-select
            v-model="priority"
            :items="['low', 'medium', 'high', 'urgent']"
            label="Priority"
            density="comfortable"
            hide-details
            style="max-width: 140px"
          />
          <v-select
            v-model="status"
            :items="['backlog', 'todo', 'in_progress', 'done']"
            label="Status"
            density="comfortable"
            hide-details
            style="max-width: 160px"
          />
          <v-text-field
            v-model="estimate"
            label="Estimate (h)"
            type="number"
            min="0"
            density="comfortable"
            hide-details
            style="max-width: 120px"
          />
        </div>
        <div class="d-flex ga-3">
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
            :items="(epics ?? []).map((e) => ({ title: e.name, value: e.id }))"
            label="Epic"
            clearable
            density="comfortable"
            hide-details
            class="flex-1-1"
          />
        </div>
      </v-card-text>
      <v-card-actions>
        <v-spacer />
        <v-btn
          variant="text"
          @click="model = false"
        >
          Cancel
        </v-btn>
        <v-btn
          color="primary"
          :disabled="!canSubmit"
          @click="submit"
        >
          Create
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>
