import { describe, expect, it, vi } from 'vitest';

import { usePolling } from './usePolling.js';

describe('usePolling', () => {
  it('calls fn on interval and stops on stop()', async () => {
    vi.useFakeTimers();
    const fn = vi.fn(async () => undefined);
    const { polling, start, stop } = usePolling(fn, 1000);
    start();
    expect(polling.value).toBe(true);
    await vi.advanceTimersByTimeAsync(2500);
    expect(fn).toHaveBeenCalledTimes(2);
    stop();
    expect(polling.value).toBe(false);
    await vi.advanceTimersByTimeAsync(2500);
    expect(fn).toHaveBeenCalledTimes(2);
    vi.useRealTimers();
  });

  it('refresh() calls fn immediately and swallows errors', async () => {
    vi.useFakeTimers();
    const fn = vi.fn(async () => {
      throw new Error('boom');
    });
    const { refresh } = usePolling(fn, 1000);
    await expect(refresh()).resolves.toBeUndefined();
    expect(fn).toHaveBeenCalledOnce();
    vi.useRealTimers();
  });
});
