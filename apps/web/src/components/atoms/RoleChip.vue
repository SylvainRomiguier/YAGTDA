<script setup lang="ts">
import { computed } from 'vue';
import type { CrewRole } from '@yagtda/shared';

const props = defineProps<{ role: CrewRole }>();

const chip = computed(() =>
  props.role === 'admin'
    ? { color: 'deep-purple', icon: 'mdi-shield-crown-outline', label: 'Admin' }
    : { color: 'grey', icon: 'mdi-account', label: 'Member' },
);
</script>

<template>
  <v-chip
    :color="chip.color"
    size="small"
    variant="tonal"
  >
    <v-icon
      :icon="chip.icon"
      start
      size="small"
    />
    {{ chip.label }}
  </v-chip>
</template>
