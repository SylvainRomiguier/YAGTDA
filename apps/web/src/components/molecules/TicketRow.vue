<script setup lang="ts">
import { computed } from 'vue';
import type { TicketPublic } from '@yagtda/shared';

const props = defineProps<{
  ticket: TicketPublic;
  epicName?: string | null;
  epicColor?: string | null;
}>();

const typeMeta = computed(() => {
  switch (props.ticket.type) {
    case 'bug':
      return { icon: 'mdi-bug', color: 'error' };
    case 'story':
      return { icon: 'mdi-book-open-page-variant', color: 'success' };
    default:
      return { icon: 'mdi-checkbox-blank-circle-outline', color: 'primary' };
  }
});

const statusColor = computed(() => {
  switch (props.ticket.status) {
    case 'done':
      return 'success';
    case 'in_progress':
      return 'info';
    case 'todo':
      return 'primary';
    default:
      return 'grey';
  }
});
</script>

<template>
  <v-list-item>
    <template #prepend>
      <v-icon
        :icon="typeMeta.icon"
        :color="typeMeta.color"
      />
    </template>
    <v-list-item-title>
      <span class="text-medium-emphasis mr-1">{{ ticket.number }}</span>
      {{ ticket.title }}
    </v-list-item-title>
    <template #append>
      <div class="d-flex align-center ga-2">
        <v-chip
          v-if="epicName"
          size="small"
          :color="epicColor ?? 'grey'"
          variant="tonal"
        >
          {{ epicName }}
        </v-chip>
        <v-chip
          v-if="ticket.estimateHours"
          size="small"
          variant="outlined"
        >
          {{ ticket.estimateHours }}h
        </v-chip>
        <v-chip
          size="small"
          :color="statusColor"
          variant="tonal"
        >
          {{ ticket.status.replace('_', ' ') }}
        </v-chip>
      </div>
    </template>
  </v-list-item>
</template>
