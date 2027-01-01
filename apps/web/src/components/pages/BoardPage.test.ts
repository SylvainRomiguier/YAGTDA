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
      global: { plugins: [vuetify, router], stubs: { TicketDrawer: true } },
    });
    await flushPromises();
    await flushPromises();

    expect(wrapper.text()).toContain('Fix the board');
  });
});
