<script setup lang="ts">
import { useAuthStore } from './stores/auth.js';

const auth = useAuthStore();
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
  </v-app>
</template>
