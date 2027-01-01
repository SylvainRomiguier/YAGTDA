import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';

import * as ticketsApi from '../api/tickets.js';
import { useTicketsStore } from './tickets.js';

vi.mock('../api/tickets.js');

const projectId = '11111111-1111-4111-8111-111111111111';

const ticket = {
  id: '22222222-2222-4222-8222-222222222222',
  projectId,
  number: 1,
  title: 'Ship it',
  description: null,
  type: 'task' as const,
  status: 'todo' as const,
  priority: 'medium' as const,
  estimateHours: null,
  assigneeId: null,
  epicId: null,
  sprintId: null,
  position: 1,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

beforeEach(() => {
  setActivePinia(createPinia());
  vi.resetAllMocks();
});

describe('tickets store', () => {
  it('loads and creates tickets', async () => {
    vi.mocked(ticketsApi.listTickets).mockResolvedValue([]);
    vi.mocked(ticketsApi.createTicket).mockResolvedValue(ticket);
    const store = useTicketsStore();
    await store.load(projectId);
    const created = await store.create({ title: 'Ship it', type: 'task', priority: 'medium', status: 'todo' });
    expect(store.tickets).toHaveLength(1);
    expect(created.number).toBe(1);
  });

  it('moveLocal is optimistic and reverts on failure', async () => {
    vi.mocked(ticketsApi.listTickets).mockResolvedValue([ticket]);
    vi.mocked(ticketsApi.moveTicket).mockRejectedValue(new Error('boom'));
    const store = useTicketsStore();
    await store.load(projectId);
    await expect(store.moveLocal(ticket.id, 'done', 5)).rejects.toThrow('boom');
    expect(store.tickets[0]!.status).toBe('todo'); // reverted
  });

  it('assignSprintLocal is optimistic and reverts on failure', async () => {
    vi.mocked(ticketsApi.listTickets).mockResolvedValue([ticket]);
    vi.mocked(ticketsApi.updateTicket).mockRejectedValue(new Error('boom'));
    const store = useTicketsStore();
    await store.load(projectId);
    await expect(store.assignSprintLocal(ticket.id, 'sprint-1')).rejects.toThrow('boom');
    expect(store.tickets[0]!.sprintId).toBeNull();
  });

  it('groups tickets by status ordered by position (board)', async () => {
    const a = { ...ticket, id: 'a', status: 'todo' as const, position: 2 };
    const b = { ...ticket, id: 'b', status: 'todo' as const, position: 1 };
    const c = { ...ticket, id: 'c', status: 'done' as const, position: 1 };
    vi.mocked(ticketsApi.listTickets).mockResolvedValue([a, b, c]);
    const store = useTicketsStore();
    await store.load(projectId);
    expect(store.byStatus.todo.map((t) => t.id)).toEqual(['b', 'a']);
    expect(store.byStatus.done).toHaveLength(1);
    expect(store.byStatus.backlog).toHaveLength(0);
  });

  it('moveLocal applies the move on success', async () => {
    vi.mocked(ticketsApi.listTickets).mockResolvedValue([ticket]);
    vi.mocked(ticketsApi.moveTicket).mockResolvedValue({ ...ticket, status: 'done', position: 5 });
    const store = useTicketsStore();
    await store.load(projectId);
    await store.moveLocal(ticket.id, 'done', 5);
    expect(store.tickets[0]!.status).toBe('done');
  });
});
