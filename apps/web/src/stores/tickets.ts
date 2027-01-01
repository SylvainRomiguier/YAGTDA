import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import type { CreateTicketInput, TicketPublic } from '@yagtda/shared';

import * as ticketsApi from '../api/tickets.js';

export const useTicketsStore = defineStore('tickets', () => {
  const tickets = ref<TicketPublic[]>([]);
  const projectId = ref<string | null>(null);
  const loaded = ref(false);
  const busy = ref(false);

  /** Board grouping (Task 11): each status column, ordered by position. */
  const byStatus = computed<{
    backlog: TicketPublic[];
    todo: TicketPublic[];
    in_progress: TicketPublic[];
    done: TicketPublic[];
  }>(() => {
    const groups = {
      backlog: [] as TicketPublic[],
      todo: [] as TicketPublic[],
      in_progress: [] as TicketPublic[],
      done: [] as TicketPublic[],
    };
    for (const t of tickets.value) groups[t.status].push(t);
    for (const list of Object.values(groups)) list.sort((a, b) => a.position - b.position);
    return groups;
  });

  async function load(pid: string): Promise<void> {
    busy.value = true;
    projectId.value = pid;
    try {
      tickets.value = await ticketsApi.listTickets(pid);
      loaded.value = true;
    } finally {
      busy.value = false;
    }
  }

  async function create(input: CreateTicketInput): Promise<TicketPublic> {
    if (!projectId.value) throw new Error('no project loaded');
    const ticket = await ticketsApi.createTicket(projectId.value, input);
    tickets.value = [...tickets.value, ticket];
    return ticket;
  }

  async function remove(id: string): Promise<void> {
    await ticketsApi.deleteTicket(id);
    tickets.value = tickets.value.filter((t) => t.id !== id);
  }

  /** Assign/unassign a sprint; optimistic, revert on failure (Task 14). */
  async function assignSprintLocal(id: string, sprintId: string | null): Promise<void> {
    const previous = tickets.value.find((t) => t.id === id);
    if (previous) {
      tickets.value = tickets.value.map((t) => (t.id === id ? { ...t, sprintId } : t));
    }
    try {
      await ticketsApi.updateTicket(id, { sprintId });
    } catch (error) {
      if (previous) {
        tickets.value = tickets.value.map((t) => (t.id === id ? previous : t));
      }
      throw error;
    }
  }

  /** Optimistic move used by the board (Task 12); revert on failure. */
  async function moveLocal(id: string, status: TicketPublic['status'], position: number): Promise<TicketPublic> {
    const previous = tickets.value.find((t) => t.id === id);
    if (previous) {
      tickets.value = tickets.value.map((t) => (t.id === id ? { ...t, status, position } : t));
    }
    try {
      return await ticketsApi.moveTicket(id, { status, position });
    } catch (error) {
      if (previous) {
        tickets.value = tickets.value.map((t) => (t.id === id ? previous : t));
      }
      throw error;
    }
  }

  function $reset(): void {
    tickets.value = [];
    projectId.value = null;
    loaded.value = false;
  }

  return { tickets, byStatus, projectId, loaded, busy, load, create, remove, moveLocal, assignSprintLocal, $reset };
});
