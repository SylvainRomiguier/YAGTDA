<script setup lang="ts">
import { useAuthStore } from '../../stores/auth.js';

const auth = useAuthStore();
</script>

<template>
  <v-container>
    <h1 class="text-h4">
      <v-icon
        icon="mdi-rocket-launch"
        class="mr-2"
      />
      Welcome{{ auth.user ? `, ${auth.user.displayName}` : '' }}
    </h1>
    <p class="text-medium-emphasis">
      Crews land in Task 7 — this page proves the auth loop end to end.
    </p>
    <v-btn
      variant="outlined"
      prepend-icon="mdi-logout"
      @click="auth.logout()"
    >
      Sign out
    </v-btn>
  </v-container>
</template>
