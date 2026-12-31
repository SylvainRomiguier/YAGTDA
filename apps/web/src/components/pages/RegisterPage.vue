<script setup lang="ts">
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { emailSchema, passwordSchema } from '@yagtda/shared';

import { useAuthStore } from '../../stores/auth.js';
import { ApiError } from '../../api/client.js';

const auth = useAuthStore();
const router = useRouter();

const displayName = ref('');
const email = ref('');
const password = ref('');
const error = ref<string | null>(null);
const loading = ref(false);

async function submit() {
  const checks = [
    displayName.value.trim().length > 0,
    emailSchema.safeParse(email.value).success,
    passwordSchema.safeParse(password.value).success,
  ];
  if (checks.some((ok) => !ok)) {
    error.value = 'Name required, valid email and password (min 8 characters) needed';
    return;
  }
  error.value = null;
  loading.value = true;
  try {
    await auth.register({
      email: email.value,
      password: password.value,
      displayName: displayName.value.trim(),
    });
    await router.push('/');
  } catch (e) {
    error.value =
      e instanceof ApiError && e.code === 'email_already_used'
        ? 'This email is already registered'
        : 'Something went wrong';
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
          icon="mdi-account-plus"
          class="mr-2"
        />
        Create your account
      </v-card-title>
      <v-card-text>
        <v-text-field
          v-model="displayName"
          label="Display name"
          prepend-inner-icon="mdi-account"
          autocomplete="name"
        />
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
          type="password"
          prepend-inner-icon="mdi-lock"
          autocomplete="new-password"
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
          to="/login"
        >
          Sign in
        </v-btn>
        <v-btn
          color="primary"
          :loading="loading"
          @click="submit"
        >
          Create account
        </v-btn>
        <v-spacer />
      </v-card-actions>
    </v-card>
  </v-container>
</template>
