import { onUnmounted, ref } from 'vue';

/**
 * Polls `fn` every `intervalMs` while `enabled`; pauses while the tab is
 * hidden (no websockets in the MVP — spec §9). Returns a manual refresh.
 */
export function usePolling(fn: () => Promise<void>, intervalMs = 15_000) {
  const polling = ref(false);
  let timer: ReturnType<typeof setInterval> | null = null;

  const refreshing = ref(false);

  async function refresh(): Promise<void> {
    refreshing.value = true;
    try {
      await fn();
    } catch {
      // polling keeps going after a failure
    } finally {
      refreshing.value = false;
    }
  }

  function start(): void {
    if (timer) return;
    polling.value = true;
    timer = setInterval(() => {
      if (document.hidden) return;
      void refresh();
    }, intervalMs);
  }

  function stop(): void {
    if (timer) clearInterval(timer);
    timer = null;
    polling.value = false;
  }

  onUnmounted(stop);

  return { polling, refreshing, refresh, start, stop };
}
