import { describe, expect, it } from 'vitest';

import { NotACrewAdminError, NotACrewMemberError } from '../../src/domain/crew.js';
import { ProjectNotFoundError } from '../../src/domain/project.js';
import { buildCrewParts } from '../helpers/container.js';

const ADMIN = '00000000-0000-4000-8000-000000000001';
const MEMBER = '00000000-0000-4000-8000-000000000002';
const OUTSIDER = '00000000-0000-4000-8000-000000000003';

async function crewWithMember() {
  const parts = buildCrewParts();
  const crew = await parts.createCrew.execute(ADMIN, 'Alpha crew');
  await parts.crewMemberRepo.add(crew.id, MEMBER, 'member');
  return { ...parts, crewId: crew.id };
}

describe('project use cases', () => {
  it('member creates a project; it appears in the crew list', async () => {
    const parts = await crewWithMember();
    const project = await parts.createProject.execute(parts.crewId, MEMBER, {
      name: 'Website',
      color: '#3b82f6',
    });
    expect(project.name).toBe('Website');
    const list = await parts.listProjects.execute(parts.crewId, MEMBER);
    expect(list).toHaveLength(1);
  });

  it('non-members cannot list or create (403 in HTTP layer)', async () => {
    const parts = await crewWithMember();
    await parts.createProject.execute(parts.crewId, ADMIN, { name: 'Website' });
    await expect(parts.listProjects.execute(parts.crewId, OUTSIDER)).rejects.toBeInstanceOf(
      NotACrewMemberError,
    );
    await expect(
      parts.createProject.execute(parts.crewId, OUTSIDER, { name: 'X' }),
    ).rejects.toBeInstanceOf(NotACrewMemberError);
  });

  it('only admins can update or delete', async () => {
    const parts = await crewWithMember();
    const project = await parts.createProject.execute(parts.crewId, ADMIN, { name: 'Website' });
    await expect(
      parts.updateProject.execute(project.id, MEMBER, { name: 'Nope' }),
    ).rejects.toBeInstanceOf(NotACrewAdminError);
    await expect(parts.deleteProject.execute(project.id, MEMBER)).rejects.toBeInstanceOf(
      NotACrewAdminError,
    );
    const updated = await parts.updateProject.execute(project.id, ADMIN, { name: 'Renamed' });
    expect(updated.name).toBe('Renamed');
    await parts.deleteProject.execute(project.id, ADMIN);
    await expect(parts.deleteProject.execute(project.id, ADMIN)).rejects.toBeInstanceOf(
      ProjectNotFoundError,
    );
  });
});
