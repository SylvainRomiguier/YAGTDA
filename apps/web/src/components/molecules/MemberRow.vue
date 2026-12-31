<script setup lang="ts">
import type { CrewMemberPublic } from '@yagtda/shared';

import RoleChip from '../atoms/RoleChip.vue';

defineProps<{ member: CrewMemberPublic; canManage: boolean }>();
defineEmits<{ remove: [member: CrewMemberPublic] }>();
</script>

<template>
  <v-list-item>
    <template #prepend>
      <v-avatar
        color="primary"
        size="36"
      >
        <span class="text-body-2">{{ member.user.displayName.charAt(0).toUpperCase() }}</span>
      </v-avatar>
    </template>
    <v-list-item-title>{{ member.user.displayName }}</v-list-item-title>
    <v-list-item-subtitle>{{ member.user.email }}</v-list-item-subtitle>
    <template #append>
      <div class="d-flex align-center ga-2">
        <RoleChip :role="member.role" />
        <v-btn
          v-if="canManage"
          icon="mdi-account-remove"
          size="small"
          variant="text"
          color="error"
          :aria-label="`Remove ${member.user.displayName}`"
          @click="$emit('remove', member)"
        />
      </div>
    </template>
  </v-list-item>
</template>
