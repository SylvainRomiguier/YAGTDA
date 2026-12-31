import { describe, expect, it } from 'vitest';

import { computePosition } from '../composables/useDragAndDrop.js';
import type { TicketPublic } from '@yagtda/shared';

function ticket(position: number): TicketPublic {
  return {
    id: `t-${position}`,
    projectId: 'p',
    number: position,
    title: 't',
    description: null,
    type: 'task',
    status: 'todo',
    priority: 'medium',
    estimateHours: null,
    assigneeId: null,
    epicId: null,
    sprintId: null,
    position,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

describe('computePosition', () => {
  it('midpoint between neighbours', () => {
    const column = [ticket(1), ticket(5), ticket(9)];
    // dragged card sits between 1 and 9 in the new order → midpoint 5
    expect(computePosition(column, 1)).toBe(5);
  });

  it('head of column lands before the right neighbour', () => {
    const column = [ticket(4), ticket(8)];
    // dragged card is first; right neighbour is 8 → 7 keeps it first
    expect(computePosition(column, 0)).toBe(7);
  });

  it('tail of column lands after the left neighbour', () => {
    const column = [ticket(2), ticket(6)];
    // dragged card is last; left neighbour is 2 → 3 keeps it last
    expect(computePosition(column, 1)).toBe(3);
  });

  it('empty column', () => {
    expect(computePosition([], 0)).toBe(1);
  });
});
