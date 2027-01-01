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
      Pick up where you left off.
    </p>
    <div class="d-flex ga-2">
      <v-btn
        color="primary"
        prepend-icon="mdi-account-group"
        :to="{ path: '/crews' }"
      >
        Go to crews
      </v-btn>
      <v-btn
        variant="outlined"
        prepend-icon="mdi-logout"
        @click="auth.logout()"
      >
        Sign out
      </v-btn>
    </div>
  </v-container>
</template>
