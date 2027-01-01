import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import { createVuetify } from 'vuetify';
import * as components from 'vuetify/components';
import * as directives from 'vuetify/directives';
import { createPinia, setActivePinia } from 'pinia';
import { createRouter, createWebHistory, type Router } from 'vue-router';

import * as projectsApi from '../../api/projects.js';
import * as epicsApi from '../../api/epics.js';
import * as crewsApi from '../../api/crews.js';
import * as ticketsApi from '../../api/tickets.js';
import BoardPage from './BoardPage.vue';
import { defineComponent } from 'vue';
import type { TicketPublic } from '@yagtda/shared';

vi.mock('../../api/projects.js');
vi.mock('../../api/epics.js');
vi.mock('../../api/crews.js');
vi.mock('../../api/tickets.js');

const vuetify = createVuetify({ components, directives });

const projectId = '0d986355-8aca-447c-a385-13cd8cea060c';

const ticket: TicketPublic = {
  id: '22222222-2222-4222-8222-222222222222',
  projectId,
  number: 1,
  title: 'Fix the board',
  description: null,
  type: 'task',
  status: 'todo',
  priority: 'medium',
  estimateHours: null,
  assigneeId: null,
  epicId: null,
  sprintId: null,
  position: 1,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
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
    routes: [{ path: '/projects/:id/board', component: BoardPage }],
  });
}

describe('BoardPage', () => {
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
    vi.mocked(epicsApi.listEpics).mockResolvedValue([]);
    vi.mocked(crewsApi.listMembers).mockResolvedValue([]);
    vi.mocked(ticketsApi.listTickets).mockResolvedValue([ticket]);
  });

  it('renders the ticket card in the Todo column', async () => {
    const router = makeRouter();
    router.push(`/projects/${projectId}/board`);
    await router.isReady();

    const wrapper = mount(BoardPage, {
      global: { plugins: [vuetify, router], stubs: { TicketDrawer: true, VueDraggable: DragStub } },
    });
    await flushPromises();
    await flushPromises();

    expect(wrapper.text()).toContain('Fix the board');
  });

  // Regression: sortablejs fires `change` on every dragover (mid-drag). A store
  // update there rebuilds the v-model lists before sortablejs applies its own
  // add/update, which double-applies the move. Persist only on drop-time events.
  it('moves the ticket on drop (@add/@update), not on @change', async () => {
    const router = makeRouter();
    router.push(`/projects/${projectId}/board`);
    await router.isReady();

    const wrapper = mount(BoardPage, {
      global: { plugins: [vuetify, router], stubs: { TicketDrawer: true, VueDraggable: DragStub } },
    });
    await flushPromises();
    await flushPromises();

    const draggables = wrapper.findAllComponents(DragStub);
    // columns render in order: backlog, todo, in_progress, done
    expect(draggables.length).toBe(4);

    draggables[1]!.vm.$emit('change', { data: ticket });
    await flushPromises();
    expect(ticketsApi.moveTicket).not.toHaveBeenCalled();

    draggables[1]!.vm.$emit('add', { data: ticket });
    await flushPromises();
    expect(ticketsApi.moveTicket).toHaveBeenCalledTimes(1);
  });
});
