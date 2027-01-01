<script setup lang="ts">
import { ref } from 'vue';

const emit = defineEmits<{ invite: [email: string] }>();
const model = defineModel<boolean>();

const email = ref('');
const invalid = ref(false);

async function submit() {
  if (!email.value.includes('@')) {
    invalid.value = true;
    return;
  }
  invalid.value = false;
  emit('invite', email.value);
  email.value = '';
  model.value = false;
}
</script>

<template>
  <v-dialog
    v-model="model"
    max-width="440"
  >
    <v-card title="Invite by email">
      <v-card-text>
        <v-text-field
          v-model="email"
          label="Email"
          placeholder="teammate@example.com"
          :error-messages="invalid ? ['Enter a valid email'] : []"
          autofocus
          @keydown.enter="submit"
        />
        <p class="text-caption text-medium-emphasis">
          They join as a member once they accept with their token.
        </p>
      </v-card-text>
      <v-card-actions>
        <v-spacer />
        <v-btn
          variant="text"
          @click="model = false"
        >
          Cancel
        </v-btn>
        <v-btn
          color="primary"
          prepend-icon="mdi-send"
          @click="submit"
        >
          Invite
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>
