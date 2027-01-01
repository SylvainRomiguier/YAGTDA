import type { TicketPublic, TicketStatus } from '@yagtda/shared';

import { useTicketsStore } from '../stores/tickets.js';

/**
 * Pure position math for board drops: place the dragged ticket between its
 * new neighbours (midpoint), or at the head/tail of the column.
 */
export function computePosition(column: TicketPublic[], index: number): number {
  const prev = column[index - 1];
  const next = column[index + 1];
  if (prev && next) return (prev.position + next.position) / 2;
  if (next) return next.position - 1;
  if (prev) return prev.position + 1;
  return 1;
}

/** Optimistic move with revert + full refetch when the server rejects it. */
export function useDragAndDrop() {
  const store = useTicketsStore();

  async function handleDrop(ticketId: string, status: TicketStatus, column: TicketPublic[]): Promise<void> {
    const index = column.findIndex((t) => t.id === ticketId);
    if (index === -1) return;
    const position = computePosition(column, index);
    try {
      await store.moveLocal(ticketId, status, position);
    } catch {
      // server rejected the move (stale state): revert and resync
      const projectId = store.projectId;
      if (projectId) {
        await store.load(projectId).catch(() => undefined);
      }
    }
  }

  return { handleDrop };
}
