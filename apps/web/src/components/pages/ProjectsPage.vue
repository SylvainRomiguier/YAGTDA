<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';

import { useProjectsStore } from '../../stores/projects.js';
import { useCrewsStore } from '../../stores/crews.js';
import { useNotifications } from '../../composables/useNotifications.js';

const route = useRoute();
const projects = useProjectsStore();
const crews = useCrewsStore();

const crewId = route.params.id as string;
const dialog = ref(false);
const name = ref('');
const color = ref('#3b82f6');
const description = ref('');
const { reportError } = useNotifications();

onMounted(() => {
  // The admin gate below reads crews.myRole — the store must be loaded first.
  crews.loadCrews().catch(() => undefined);
  projects.load(crewId).catch(() => undefined);
});

async function create() {
  if (!name.value.trim()) return;
  try {
    await projects.create(crewId, {
      name: name.value.trim(),
      color: color.value,
      description: description.value.trim() || undefined,
    });
    dialog.value = false;
    name.value = '';
    description.value = '';
  } catch (error) {
    reportError(error);
  }
}
</script>

<template>
  <v-container max-width="960">
    <div class="d-flex align-center mb-4">
      <h1 class="text-h5">
        <v-icon
          icon="mdi-view-grid"
          class="mr-2"
        />
        Projects
      </h1>
      <v-spacer />
      <v-btn
        v-if="crews.crews.find((c) => c.id === crewId)?.myRole === 'admin'"
        color="primary"
        size="small"
        prepend-icon="mdi-plus"
        @click="dialog = true"
      >
        New project
      </v-btn>
    </div>

    <v-row>
      <v-col
        v-for="project in projects.projects"
        :key="project.id"
        cols="12"
        sm="6"
        md="4"
      >
        <v-card
          hover
          :to="{ path: `/projects/${project.id}` }"
        >
          <v-card-title class="d-flex align-center">
            <v-avatar
              :color="project.color ?? 'grey'"
              size="12"
              class="mr-2"
            />
            {{ project.name }}
          </v-card-title>
          <v-card-text
            v-if="project.description"
            class="text-body-2 text-medium-emphasis"
          >
            {{ project.description }}
          </v-card-text>
        </v-card>
      </v-col>
      <v-col
        v-if="projects.projects.length === 0 && projects.loaded"
        cols="12"
      >
        <v-card
          variant="outlined"
          class="text-center py-8"
        >
          <div class="text-h6">
            No projects yet
          </div>
        </v-card>
      </v-col>
    </v-row>

    <v-dialog
      v-model="dialog"
      max-width="480"
    >
      <v-card title="New project">
        <v-card-text>
          <v-text-field
            v-model="name"
            label="Name"
            autofocus
          />
          <v-text-field
            v-model="description"
            label="Description"
            textarea
          />
          <v-color-picker
            v-model="color"
            mode="hex"
            hide-mode-switch
            hide-sliders
            hide-inputs
            flat
          />
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn
            variant="text"
            @click="dialog = false"
          >
            Cancel
          </v-btn>
          <v-btn
            color="primary"
            @click="create"
          >
            Create
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </v-container>
</template>
