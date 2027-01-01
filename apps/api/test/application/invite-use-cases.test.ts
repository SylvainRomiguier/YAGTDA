import { describe, expect, it } from 'vitest';

import { NotACrewAdminError } from '../../src/domain/crew.js';
import {
  AlreadyMemberError,
  InviteEmailMismatchError,
  InviteExpiredError,
  InviteNotFoundError,
} from '../../src/domain/invite.js';
import { buildCrewParts, InMemoryUsers } from '../helpers/container.js';

async function crewWithAdmin() {
  const userRepo = new InMemoryUsers();
  const ada = await userRepo.create({ email: 'ada@example.com', passwordHash: 'h', displayName: 'Ada' });
  const bob = await userRepo.create({ email: 'bob@example.com', passwordHash: 'h', displayName: 'Bob' });
  const carol = await userRepo.create({ email: 'carol@example.com', passwordHash: 'h', displayName: 'Carol' });
  const parts = buildCrewParts(userRepo);
  const crew = await parts.createCrew.execute(ada.id, 'Alpha crew');
  return { ...parts, crewId: crew.id, adaId: ada.id, bobId: bob.id, carolId: carol.id };
}

describe('invite use cases', () => {
  it('only admins can invite', async () => {
    const parts = await crewWithAdmin();
    await parts.crewMemberRepo.add(parts.crewId, parts.bobId, 'member');
    await expect(
      parts.createInvite.execute(parts.crewId, parts.bobId, 'dave@example.com'),
    ).rejects.toBeInstanceOf(NotACrewAdminError);
  });

  it('admin invites by email (lowercased); invitee joins as member', async () => {
    const parts = await crewWithAdmin();
    const invite = await parts.createInvite.execute(parts.crewId, parts.adaId, 'Carol@Example.com');
    expect(invite.email).toBe('carol@example.com');
    expect(invite.token).toBeTruthy();

    const { crewId } = await parts.acceptInvite.execute(invite.token, parts.carolId);
    expect(crewId).toBe(parts.crewId);
    const membership = await parts.crewMemberRepo.find(parts.crewId, parts.carolId);
    expect(membership?.role).toBe('member');
  });

  it('expired invite is rejected', async () => {
    const parts = await crewWithAdmin();
    await parts.inviteRepo.create(
      parts.crewId,
      'carol@example.com',
      'expired-token',
      new Date(Date.now() - 1000),
    );
    await expect(parts.acceptInvite.execute('expired-token', parts.carolId)).rejects.toBeInstanceOf(
      InviteExpiredError,
    );
  });

  it('unknown token and wrong email are rejected', async () => {
    const parts = await crewWithAdmin();
    await expect(parts.acceptInvite.execute('nope', parts.adaId)).rejects.toBeInstanceOf(
      InviteNotFoundError,
    );

    const invite = await parts.createInvite.execute(parts.crewId, parts.adaId, 'carol@example.com');
    await expect(parts.acceptInvite.execute(invite.token, parts.bobId)).rejects.toBeInstanceOf(
      InviteEmailMismatchError,
    );
  });

  it('already a member cannot join again', async () => {
    const parts = await crewWithAdmin();
    const invite = await parts.createInvite.execute(parts.crewId, parts.adaId, 'ada@example.com');
    await expect(parts.acceptInvite.execute(invite.token, parts.adaId)).rejects.toBeInstanceOf(
      AlreadyMemberError,
    );
  });

  it('an accepted invite is consumed (single use)', async () => {
    const parts = await crewWithAdmin();
    const invite = await parts.createInvite.execute(parts.crewId, parts.adaId, 'carol@example.com');
    await parts.acceptInvite.execute(invite.token, parts.carolId);

    // Removed member cannot rejoin with the stale token.
    await parts.crewMemberRepo.remove(parts.crewId, parts.carolId);
    await expect(parts.acceptInvite.execute(invite.token, parts.carolId)).rejects.toBeInstanceOf(
      InviteNotFoundError,
    );
  });
});
