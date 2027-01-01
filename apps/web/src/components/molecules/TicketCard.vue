<script setup lang="ts">
import { computed } from 'vue';
import type { TicketPublic } from '@yagtda/shared';

import PriorityChip from '../atoms/PriorityChip.vue';

const props = defineProps<{
  ticket: TicketPublic;
  assigneeName?: string | null;
  epicName?: string | null;
  epicColor?: string | null;
  sprintName?: string | null;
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

const initials = computed(() =>
  props.assigneeName
    ? props.assigneeName
        .split(/\s+/)
        .map((w) => w.charAt(0))
        .join('')
        .slice(0, 2)
        .toUpperCase()
    : null,
);
</script>

<template>
  <v-card
    class="ticket-card pa-3"
    variant="outlined"
  >
    <div class="d-flex align-center text-caption text-medium-emphasis mb-1">
      <v-icon
        :icon="typeMeta.icon"
        :color="typeMeta.color"
        size="small"
        class="mr-1"
      />
      {{ ticket.number }}
      <v-spacer />
      <span
        v-if="ticket.estimateHours"
        class="mr-2"
      >
        {{ ticket.estimateHours }}h
      </span>
      <v-avatar
        v-if="initials"
        size="20"
        color="primary"
      >
        <span class="text-overline">{{ initials }}</span>
      </v-avatar>
    </div>
    <div class="text-body-2 mb-2">
      {{ ticket.title }}
    </div>
    <div class="d-flex align-center ga-1 flex-wrap">
      <PriorityChip :priority="ticket.priority" />
      <v-chip
        v-if="epicName"
        size="x-small"
        :color="epicColor ?? 'grey'"
        variant="tonal"
      >
        {{ epicName }}
      </v-chip>
      <v-chip
        v-if="sprintName"
        size="x-small"
        color="info"
        variant="tonal"
      >
        {{ sprintName }}
      </v-chip>
    </div>
  </v-card>
</template>

<style scoped>
.ticket-card {
  cursor: pointer;
}
</style>
