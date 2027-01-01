import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import { createVuetify } from 'vuetify';
import * as components from 'vuetify/components';
import * as directives from 'vuetify/directives';
import { createPinia, setActivePinia } from 'pinia';
import { createRouter, createWebHistory, type Router } from 'vue-router';
import { defineComponent } from 'vue';
import type { SprintPublic, TicketPublic } from '@yagtda/shared';

import * as projectsApi from '../../api/projects.js';
import * as sprintsApi from '../../api/sprints.js';
import * as ticketsApi from '../../api/tickets.js';
import BacklogPage from './BacklogPage.vue';

vi.mock('../../api/projects.js');
vi.mock('../../api/sprints.js');
vi.mock('../../api/tickets.js');

const vuetify = createVuetify({ components, directives });

const projectId = '0d986355-8aca-447c-a385-13cd8cea060c';
const sprintId = '44444444-4444-4444-4444-444444444444';

function makeTicket(id: string, overrides: Partial<TicketPublic> = {}): TicketPublic {
  return {
    id,
    projectId,
    number: 1,
    title: 'websockets',
    description: null,
    type: 'task',
    status: 'todo',
    priority: 'medium',
    estimateHours: null,
    assigneeId: null,
    epicId: null,
    sprintId,
    position: 1,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    ...overrides,
  };
}

const sprint: SprintPublic = {
  id: sprintId,
  projectId,
  name: 'Q1-S1',
  status: 'active',
  startsOn: null,
  endsOn: null,
  createdAt: new Date().toISOString(),
};

/** Stand-in for VueDraggable: renders items, lets tests emit drag events. */
const DragStub = defineComponent({
  name: 'VueDraggable',
  props: { modelValue: { type: Array, default: () => [] } },
  emits: ['add', 'remove', 'update', 'change'],
  template: '<div class="drag-stub"><slot /></div>',
});

function makeRouter(): Router {
  return createRouter({
    history: createWebHistory(),
    routes: [{ path: '/projects/:id/backlog', component: BacklogPage }],
  });
}

async function mountPage() {
  const router = makeRouter();
  router.push(`/projects/${projectId}/backlog`);
  await router.isReady();
  const wrapper = mount(BacklogPage, {
    global: { plugins: [vuetify, router], stubs: { VueDraggable: DragStub } },
  });
  await flushPromises();
  await flushPromises();
  return wrapper;
}

describe('BacklogPage drag & drop', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.resetAllMocks();
    vi.mocked(projectsApi.getProject).mockResolvedValue({
      id: projectId,
      crewId: '33333333-3333-4333-8333-333333333333',
      name: 'Yagtda',
      color: '#60a5fa',
      description: null,
      createdAt: new Date().toISOString(),
    });
    vi.mocked(sprintsApi.listSprints).mockResolvedValue([sprint]);
  });

  // Regression: @change fires on every dragover (mid-drag). Assigning the
  // sprint there rebuilds the v-model lists before sortablejs applies its own
  // add/remove, duplicating cards and dropping the wrong ticket. The page must
  // persist only on @add (drop-time).
  it('assigns sprint on drop (@add), not on @change', async () => {
    const inBacklog = makeTicket('11111111-1111-1111-1111-111111111111', { sprintId: null });
    const inSprint = makeTicket('22222222-2222-4444-8222-222222222222', { sprintId });
    vi.mocked(ticketsApi.listTickets).mockResolvedValue([inBacklog, inSprint]);
    vi.mocked(ticketsApi.updateTicket).mockResolvedValue(inBacklog);

    const wrapper = await mountPage();
    const draggables = wrapper.findAllComponents(DragStub);
    // [backlog, sprint]
    expect(draggables.length).toBe(2);

    // Mid-drag noise must not hit the API.
    draggables[0]!.vm.$emit('change', { data: inSprint });
    await flushPromises();
    expect(ticketsApi.updateTicket).not.toHaveBeenCalled();

    // Drop on backlog: exactly one PATCH unassigning the sprint.
    draggables[0]!.vm.$emit('add', { data: inSprint });
    await flushPromises();
    expect(ticketsApi.updateTicket).toHaveBeenCalledTimes(1);
    expect(ticketsApi.updateTicket).toHaveBeenCalledWith(inSprint.id, { sprintId: null });
  });

  it('assigns sprint when dropping a backlog ticket onto a sprint', async () => {
    const inBacklog = makeTicket('11111111-1111-1111-1111-111111111111', { sprintId: null });
    vi.mocked(ticketsApi.listTickets).mockResolvedValue([inBacklog]);
    vi.mocked(ticketsApi.updateTicket).mockResolvedValue({ ...inBacklog, sprintId });

    const wrapper = await mountPage();
    const draggables = wrapper.findAllComponents(DragStub);

    draggables[1]!.vm.$emit('add', { data: inBacklog });
    await flushPromises();
    expect(ticketsApi.updateTicket).toHaveBeenCalledTimes(1);
    expect(ticketsApi.updateTicket).toHaveBeenCalledWith(inBacklog.id, { sprintId });
  });
});