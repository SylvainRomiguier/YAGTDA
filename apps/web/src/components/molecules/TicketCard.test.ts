import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import { createVuetify } from 'vuetify';
import * as components from 'vuetify/components';
import * as directives from 'vuetify/directives';

import TicketCard from './TicketCard.vue';
import type { TicketPublic } from '@yagtda/shared';

const vuetify = createVuetify({ components, directives });

const ticket: TicketPublic = {
  id: '22222222-2222-4222-8222-222222222222',
  projectId: '11111111-1111-4111-8111-111111111111',
  number: 7,
  title: 'Fix the board',
  description: null,
  type: 'bug',
  status: 'todo',
  priority: 'urgent',
  estimateHours: 2.5,
  assigneeId: null,
  epicId: null,
  sprintId: null,
  position: 1,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

describe('TicketCard', () => {
  it('shows number, title, estimate, and priority', () => {
    const wrapper = mount(TicketCard, {
      props: { ticket },
      global: { plugins: [vuetify] },
    });
    expect(wrapper.text()).toContain('7');
    expect(wrapper.text()).toContain('Fix the board');
    expect(wrapper.text()).toContain('2.5h');
    expect(wrapper.text()).toContain('urgent');
  });

  it('shows assignee initials and epic chip when provided', () => {
    const wrapper = mount(TicketCard, {
      props: { ticket, assigneeName: 'Ada Lovelace', epicName: 'Core', epicColor: '#f00' },
      global: { plugins: [vuetify] },
    });
    expect(wrapper.text()).toContain('AL');
    expect(wrapper.text()).toContain('Core');
  });
});
