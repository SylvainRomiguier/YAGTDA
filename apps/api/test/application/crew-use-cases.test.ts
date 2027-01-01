import { describe, expect, it } from 'vitest';

import { LastAdminError, NotACrewAdminError, NotACrewMemberError } from '../../src/domain/crew.js';
import { buildCrewParts } from '../helpers/container.js';

const ADMIN = '00000000-0000-4000-8000-000000000001';
const MEMBER = '00000000-0000-4000-8000-000000000002';
const OUTSIDER = '00000000-0000-4000-8000-000000000003';

async function crewWithAdmin() {
  const parts = buildCrewParts();
  // InMemoryUsers assigns sequential ids …001/…002, matching ADMIN/MEMBER.
  await parts.userRepo.create({ email: 'admin@example.com', passwordHash: 'h', displayName: 'Admin' });
  await parts.userRepo.create({ email: 'member@example.com', passwordHash: 'h', displayName: 'Member' });
  const crew = await parts.createCrew.execute(ADMIN, 'Alpha crew');
  await parts.crewMemberRepo.add(crew.id, MEMBER, 'member');
  return { ...parts, crewId: crew.id };
}

describe('crew use cases', () => {
  it('creator becomes admin and sees the crew in their list', async () => {
    const parts = buildCrewParts();
    const crew = await parts.createCrew.execute(ADMIN, 'Alpha crew');
    expect(crew.myRole).toBe('admin');
    const mine = await parts.listMyCrews.execute(ADMIN);
    expect(mine).toHaveLength(1);
    expect(mine[0]!.name).toBe('Alpha crew');
  });

  it('non-member cannot read the crew (403 in HTTP layer)', async () => {
    const parts = await crewWithAdmin();
    await expect(parts.getCrew.execute(parts.crewId, OUTSIDER)).rejects.toBeInstanceOf(
      NotACrewMemberError,
    );
  });

  it('member cannot rename the crew, admin can', async () => {
    const parts = await crewWithAdmin();
    await expect(parts.updateCrew.execute(parts.crewId, MEMBER, 'nope')).rejects.toBeInstanceOf(
      NotACrewAdminError,
    );
    const updated = await parts.updateCrew.execute(parts.crewId, ADMIN, 'Renamed');
    expect(updated.name).toBe('Renamed');
  });

  it('admin cannot remove the last admin', async () => {
    const parts = await crewWithAdmin();
    await expect(
      parts.removeMember.execute(parts.crewId, ADMIN, ADMIN),
    ).rejects.toBeInstanceOf(LastAdminError);
  });

  it('admin can remove a plain member', async () => {
    const parts = await crewWithAdmin();
    await parts.removeMember.execute(parts.crewId, ADMIN, MEMBER);
    expect(await parts.listMembers.execute(parts.crewId, ADMIN)).toHaveLength(1);
  });

  it('admin can delete the crew', async () => {
    const parts = await crewWithAdmin();
    await parts.deleteCrew.execute(parts.crewId, ADMIN);
    expect(await parts.crewRepo.findById(parts.crewId)).toBeNull();
  });
});
