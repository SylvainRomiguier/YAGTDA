import { describe, expect, it } from 'vitest';

import { canTransitionSprint } from '../../src/domain/sprint.js';
import { ActiveSprintExistsError, InvalidSprintTransitionError } from '../../src/domain/sprint.js';
import { buildCrewParts } from '../helpers/container.js';

const ADMIN = '00000000-0000-4000-8000-000000000001';

async function setup() {
  const parts = buildCrewParts();
  const crew = await parts.createCrew.execute(ADMIN, 'Alpha crew');
  const project = await parts.createProject.execute(crew.id, ADMIN, { name: 'Website' });
  return { ...parts, projectId: project.id };
}

describe('sprint state machine', () => {
  it('planned→active→closed, active can pause back to planned, closed is final', () => {
    expect(canTransitionSprint('planned', 'active')).toBe(true);
    expect(canTransitionSprint('active', 'closed')).toBe(true);
    expect(canTransitionSprint('active', 'planned')).toBe(true);
    expect(canTransitionSprint('closed', 'active')).toBe(false);
    expect(canTransitionSprint('planned', 'closed')).toBe(true);
  });
});

describe('sprint use cases', () => {
  it('activates a sprint; a second activation is rejected', async () => {
    const parts = await setup();
    const s1 = await parts.createSprint.execute(parts.projectId, ADMIN, { name: 'S1' });
    const s2 = await parts.createSprint.execute(parts.projectId, ADMIN, { name: 'S2' });

    await parts.updateSprint.execute(s1.id, ADMIN, { status: 'active' });
    await expect(
      parts.updateSprint.execute(s2.id, ADMIN, { status: 'active' }),
    ).rejects.toBeInstanceOf(ActiveSprintExistsError);
  });

  it('closed sprints cannot be reopened', async () => {
    const parts = await setup();
    const s = await parts.createSprint.execute(parts.projectId, ADMIN, { name: 'S1' });
    await parts.updateSprint.execute(s.id, ADMIN, { status: 'active' });
    await parts.updateSprint.execute(s.id, ADMIN, { status: 'closed' });
    await expect(
      parts.updateSprint.execute(s.id, ADMIN, { status: 'active' }),
    ).rejects.toBeInstanceOf(InvalidSprintTransitionError);
  });
});
