<script setup lang="ts">
import { ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { emailSchema, passwordSchema } from '@yagtda/shared';

import { useAuthStore } from '../../stores/auth.js';
import { ApiError } from '../../api/client.js';

const auth = useAuthStore();
const router = useRouter();
const route = useRoute();

const email = ref('');
const password = ref('');
const showPassword = ref(false);
const error = ref<string | null>(null);
const loading = ref(false);

async function submit() {
  const emailCheck = emailSchema.safeParse(email.value);
  const passwordCheck = passwordSchema.safeParse(password.value);
  if (!emailCheck.success || !passwordCheck.success) {
    error.value = 'Invalid email or password (min 8 characters)';
    return;
  }
  error.value = null;
  loading.value = true;
  try {
    await auth.login({ email: email.value, password: password.value });
    const next = typeof route.query.next === 'string' ? route.query.next : '/';
    await router.push(next);
  } catch (e) {
    error.value = e instanceof ApiError ? 'Invalid email or password' : 'Something went wrong';
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <v-container
    class="fill-height"
    max-width="420"
  >
    <v-card
      class="pa-6"
      elevation="8"
    >
      <v-card-title class="text-h5 text-center">
        <v-icon
          icon="mdi-rocket-launch"
          class="mr-2"
        />
        Sign in
      </v-card-title>
      <v-card-text>
        <v-text-field
          v-model="email"
          label="Email"
          type="email"
          prepend-inner-icon="mdi-email"
          autocomplete="email"
        />
        <v-text-field
          v-model="password"
          label="Password"
          :type="showPassword ? 'text' : 'password'"
          :append-inner-icon="showPassword ? 'mdi-eye-off' : 'mdi-eye'"
          prepend-inner-icon="mdi-lock"
          autocomplete="current-password"
          @click:append-inner="showPassword = !showPassword"
          @keyup.enter="submit"
        />
        <v-alert
          v-if="error"
          type="error"
          density="compact"
          class="mb-2"
        >
          {{ error }}
        </v-alert>
      </v-card-text>
      <v-card-actions>
        <v-spacer />
        <v-btn
          variant="text"
          to="/register"
        >
          Create an account
        </v-btn>
        <v-btn
          color="primary"
          :loading="loading"
          @click="submit"
        >
          Sign in
        </v-btn>
        <v-spacer />
      </v-card-actions>
    </v-card>
  </v-container>
</template>
