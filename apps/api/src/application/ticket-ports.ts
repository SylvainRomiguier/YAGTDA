import type { TicketFilters } from '@yagtda/shared';

import type { Ticket, TicketPriority, TicketStatus, TicketType } from '../domain/ticket.js';

export interface TicketCreateData {
  projectId: string;
  title: string;
  description?: string | null;
  type: TicketType;
  status: TicketStatus;
  priority: TicketPriority;
  estimateHours?: number | null;
  assigneeId?: string | null;
  epicId?: string | null;
  sprintId?: string | null;
}

export interface TicketRepository {
  findById(id: string): Promise<Ticket | null>;
  listByProject(projectId: string, filters: TicketFilters): Promise<Ticket[]>;
  /** Assigns the next per-project number and appends at the bottom of its column. */
  create(data: TicketCreateData): Promise<Ticket>;
  update(id: string, data: Partial<Omit<Ticket, 'id' | 'projectId' | 'number' | 'createdAt'>>): Promise<Ticket>;
  delete(id: string): Promise<void>;
}
