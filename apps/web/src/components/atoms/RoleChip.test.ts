import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import { createVuetify } from 'vuetify';
import * as components from 'vuetify/components';
import * as directives from 'vuetify/directives';

import RoleChip from './RoleChip.vue';

const vuetify = createVuetify({ components, directives });

describe('RoleChip', () => {
  it('shows Admin for admins', () => {
    const wrapper = mount(RoleChip, { props: { role: 'admin' }, global: { plugins: [vuetify] } });
    expect(wrapper.text()).toContain('Admin');
  });

  it('shows Member for members', () => {
    const wrapper = mount(RoleChip, { props: { role: 'member' }, global: { plugins: [vuetify] } });
    expect(wrapper.text()).toContain('Member');
  });
});
