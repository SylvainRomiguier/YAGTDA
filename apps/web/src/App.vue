<script setup lang="ts">
import { useAuthStore } from './stores/auth.js';
import { useNotifications } from './composables/useNotifications.js';

const auth = useAuthStore();
const { message, clear } = useNotifications();
</script>

<template>
  <v-app>
    <v-app-bar
      v-if="auth.isAuthenticated"
      flat
    >
      <v-app-bar-title>
        <v-icon
          icon="mdi-rocket-launch"
          class="mr-2"
        />
        YAGTDA
      </v-app-bar-title>
      <template #append>
        <v-btn
          icon="mdi-logout"
          title="Sign out"
          @click="auth.logout()"
        />
      </template>
    </v-app-bar>
    <v-main>
      <router-view />
    </v-main>

    <v-snackbar
      :model-value="message !== null"
      color="error"
      @update:model-value="clear"
    >
      {{ message }}
      <template #actions>
        <v-btn
          icon="mdi-close"
          variant="text"
          aria-label="Close notification"
          @click="clear"
        />
      </template>
    </v-snackbar>
  </v-app>
</template>
