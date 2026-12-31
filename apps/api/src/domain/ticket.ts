/** Ticket domain — no I/O imports (AGENTS.md §2). */

export const TICKET_STATUSES = ['backlog', 'todo', 'in_progress', 'done'] as const;
export type TicketStatus = (typeof TICKET_STATUSES)[number];

export const TICKET_TYPES = ['task', 'bug', 'story'] as const;
export type TicketType = (typeof TICKET_TYPES)[number];

export const TICKET_PRIORITIES = ['low', 'medium', 'high', 'urgent'] as const;
export type TicketPriority = (typeof TICKET_PRIORITIES)[number];

export interface Ticket {
  id: string;
  projectId: string;
  number: number;
  title: string;
  description: string | null;
  type: TicketType;
  status: TicketStatus;
  priority: TicketPriority;
  estimateHours: number | null;
  assigneeId: string | null;
  epicId: string | null;
  sprintId: string | null;
  position: number;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * The only state machine (spec §2). MVP boards allow free movement
 * (drag-and-drop is adjacency-free); done ↔ in_progress reopen is the
 * one rule users notice, and future restrictions plug in here.
 */
export function canTransition(from: TicketStatus, to: TicketStatus): boolean {
  // MVP: free movement on the board (spec §2 — "drag-and-drop enforces
  // adjacency-free moves"); unknown statuses are rejected here.
  return TICKET_STATUSES.includes(from) && TICKET_STATUSES.includes(to);
}

export class TicketNotFoundError extends Error {
  constructor() {
    super('Ticket not found');
    this.name = 'TicketNotFoundError';
  }
}

export class AssigneeNotMemberError extends Error {
  constructor() {
    super('Assignee must be a member of the crew');
    this.name = 'AssigneeNotMemberError';
  }
}
