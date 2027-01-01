import { onUnmounted, ref } from 'vue';

/**
 * Polls `fn` every `intervalMs` while `enabled`; pauses while the tab is
 * hidden (no websockets in the MVP — spec §9). Returns a manual refresh.
 */
export function usePolling(fn: () => Promise<void>, intervalMs = 15_000) {
  const polling = ref(false);
  let timer: ReturnType<typeof setInterval> | null = null;

  async function refresh(): Promise<void> {
    await fn().catch(() => undefined);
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

  return { polling, refresh, start, stop };
}
