<script setup lang="ts">
import { computed } from 'vue';
import type { TicketPriority } from '@yagtda/shared';

const props = defineProps<{ priority: TicketPriority }>();

const meta = computed(() => {
  switch (props.priority) {
    case 'urgent':
      return { color: 'deep-orange', icon: 'mdi-arrow-up-bold-circle' };
    case 'high':
      return { color: 'orange', icon: 'mdi-arrow-up-bold' };
    case 'medium':
      return { color: 'grey', icon: 'mdi-minus' };
    default:
      return { color: 'light-green', icon: 'mdi-arrow-down' };
  }
});
</script>

<template>
  <v-chip
    size="x-small"
    :color="meta.color"
    variant="tonal"
  >
    <v-icon
      :icon="meta.icon"
      start
      size="small"
    />
    {{ props.priority }}
  </v-chip>
</template>
