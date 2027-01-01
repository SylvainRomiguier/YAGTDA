import { describe, expect, it } from 'vitest';

import { canTransition, AssigneeNotMemberError } from '../../src/domain/ticket.js';
import { EpicNotFoundError } from '../../src/domain/epic.js';
import { SprintNotFoundError } from '../../src/domain/sprint.js';
import { buildCrewParts } from '../helpers/container.js';

const ADMIN = '00000000-0000-4000-8000-000000000001';
const MEMBER = '00000000-0000-4000-8000-000000000002';

async function setup() {
  const parts = buildCrewParts();
  const crew = await parts.createCrew.execute(ADMIN, 'Alpha crew');
  await parts.crewMemberRepo.add(crew.id, MEMBER, 'member');
  const project = await parts.createProject.execute(crew.id, ADMIN, { name: 'Website' });
  return { ...parts, crewId: crew.id, projectId: project.id };
}

describe('ticket state machine', () => {
  it('MVP allows free movement between any statuses', () => {
    expect(canTransition('backlog', 'in_progress')).toBe(true);
    expect(canTransition('done', 'in_progress')).toBe(true);
    expect(canTransition('todo', 'done')).toBe(true);
  });
});

describe('ticket use cases', () => {
  it('numbers tickets per project and orders by position', async () => {
    const parts = await setup();
    const other = await parts.createProject.execute(parts.crewId, ADMIN, { name: 'Mobile' });

    const t1 = await parts.createTicket.execute(parts.projectId, MEMBER, {
      title: 'First',
      type: 'task',
      status: 'todo',
      priority: 'medium',
    });
    const t2 = await parts.createTicket.execute(parts.projectId, MEMBER, {
      title: 'Second',
      type: 'bug',
      status: 'todo',
      priority: 'high',
    });
    const t3 = await parts.createTicket.execute(other.id, MEMBER, {
      title: 'Other project',
      type: 'story',
      status: 'backlog',
      priority: 'low',
    });

    expect(t1.number).toBe(1);
    expect(t2.number).toBe(2);
    expect(t3.number).toBe(1); // numbering is per project

    const list = await parts.listTickets.execute(parts.projectId, MEMBER, {});
    expect(list.map((t) => t.title)).toEqual(['First', 'Second']);
  });

  it('filters by status and assignee', async () => {
    const parts = await setup();
    await parts.createTicket.execute(parts.projectId, MEMBER, {
      title: 'A',
      type: 'task',
      status: 'todo',
      priority: 'medium',
      assigneeId: MEMBER,
    });
    await parts.createTicket.execute(parts.projectId, MEMBER, {
      title: 'B',
      type: 'task',
      status: 'done',
      priority: 'medium',
    });

    const todo = await parts.listTickets.execute(parts.projectId, MEMBER, { status: 'todo' });
    expect(todo).toHaveLength(1);
    const mine = await parts.listTickets.execute(parts.projectId, MEMBER, { assignee: MEMBER });
    expect(mine.map((t) => t.title)).toEqual(['A']);
  });

  it('move changes status and position', async () => {
    const parts = await setup();
    const t = await parts.createTicket.execute(parts.projectId, MEMBER, {
      title: 'A',
      type: 'task',
      status: 'backlog',
      priority: 'medium',
    });
    const moved = await parts.moveTicket.execute(t.id, MEMBER, { status: 'in_progress', position: 42 });
    expect(moved.status).toBe('in_progress');
    expect(moved.position).toBe(42);
  });

  it('rejects epic/sprint links that belong to another project', async () => {
    const parts = await setup();
    const other = await parts.createProject.execute(parts.crewId, ADMIN, { name: 'Mobile' });
    const foreignEpic = await parts.createEpic.execute(other.id, ADMIN, { name: 'Elsewhere' });
    const foreignSprint = await parts.createSprint.execute(other.id, ADMIN, { name: 'Sprint X' });

    await expect(
      parts.createTicket.execute(parts.projectId, MEMBER, {
        title: 'A',
        type: 'task',
        status: 'todo',
        priority: 'medium',
        epicId: foreignEpic.id,
      }),
    ).rejects.toBeInstanceOf(EpicNotFoundError);

    await expect(
      parts.createTicket.execute(parts.projectId, MEMBER, {
        title: 'A',
        type: 'task',
        status: 'todo',
        priority: 'medium',
        sprintId: foreignSprint.id,
      }),
    ).rejects.toBeInstanceOf(SprintNotFoundError);

    // Same-project links are fine, on create and on update.
    const epic = await parts.createEpic.execute(parts.projectId, ADMIN, { name: 'Here' });
    const ticket = await parts.createTicket.execute(parts.projectId, MEMBER, {
      title: 'A',
      type: 'task',
      status: 'todo',
      priority: 'medium',
      epicId: epic.id,
    });
    expect(ticket.epicId).toBe(epic.id);
    await expect(
      parts.updateTicket.execute(ticket.id, MEMBER, { epicId: foreignEpic.id }),
    ).rejects.toBeInstanceOf(EpicNotFoundError);
  });

  it('assignee must be a crew member', async () => {
    const parts = await setup();
    const outsider = '00000000-0000-4000-8000-000000000009';
    await expect(
      parts.createTicket.execute(parts.projectId, MEMBER, {
        title: 'A',
        type: 'task',
        status: 'todo',
        priority: 'medium',
        assigneeId: outsider,
      }),
    ).rejects.toBeInstanceOf(AssigneeNotMemberError);

    const existing = await parts.createTicket.execute(parts.projectId, MEMBER, {
      title: 'B',
      type: 'task',
      status: 'todo',
      priority: 'medium',
    });
    await expect(
      parts.updateTicket.execute(existing.id, MEMBER, { assigneeId: outsider }),
    ).rejects.toBeInstanceOf(AssigneeNotMemberError);
  });
});
