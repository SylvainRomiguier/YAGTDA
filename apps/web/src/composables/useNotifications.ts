import { ref } from 'vue';

/** Module-level singleton: any component reports, App.vue renders the banner. */
const message = ref<string | null>(null);

/**
 * Mutations report failures here instead of dying as unhandled rejections
 * with zero user feedback.
 */
export function useNotifications() {
  function reportError(error: unknown): void {
    message.value =
      error instanceof Error && error.message ? error.message : 'Something went wrong.';
  }

  function clear(): void {
    message.value = null;
  }

  return { message, reportError, clear };
}