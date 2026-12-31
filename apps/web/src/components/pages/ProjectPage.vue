<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';

import * as projectsApi from '../../api/projects.js';
import type { ProjectPublic } from '@yagtda/shared';

const route = useRoute();
const project = ref<ProjectPublic | null>(null);

onMounted(async () => {
  project.value = await projectsApi.getProject(route.params.id as string).catch(() => null);
});
</script>

<template>
  <v-container
    v-if="project"
    max-width="960"
  >
    <h1 class="text-h4 mb-2">
      <v-avatar
        :color="project.color ?? 'grey'"
        size="16"
        class="mr-2"
      />
      {{ project.name }}
    </h1>
    <p
      v-if="project.description"
      class="text-medium-emphasis"
    >
      {{ project.description }}
    </p>
    <v-card
      variant="outlined"
      class="text-center py-8 mt-4"
    >
      <v-icon size="40">
        mdi-clipboard-text-outline
      </v-icon>
      <div class="text-h6 mt-2">
        Tickets land in Task 9–11
      </div>
    </v-card>
  </v-container>
</template>
