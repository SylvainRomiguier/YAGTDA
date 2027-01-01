import { randomBytes } from 'node:crypto';

import type { InvitePublic } from '@yagtda/shared';

import {
  AlreadyMemberError,
  InviteEmailMismatchError,
  InviteExpiredError,
  InviteNotFoundError,
  type Invite,
} from '../../domain/invite.js';
import type { InviteRepository } from '../invite-ports.js';
import type { CrewMemberRepository } from '../crew-ports.js';
import type { UserRepository } from '../ports.js';
import type { CrewAccess } from './crew-use-cases.js';

export const INVITE_TTL_DAYS = 7;

export class CreateInvite {
  constructor(
    private readonly access: CrewAccess,
    private readonly invites: InviteRepository,
  ) {}

  async execute(crewId: string, actorId: string, email: string): Promise<InvitePublic> {
    await this.access.requireAdmin(crewId, actorId);
    const token = randomBytes(32).toString('base64url');
    const expiresAt = new Date(Date.now() + INVITE_TTL_DAYS * 24 * 60 * 60 * 1000);
    const invite = await this.invites.create(crewId, email.toLowerCase(), token, expiresAt);
    return toPublic(invite);
  }
}

export class ListInvites {
  constructor(
    private readonly access: CrewAccess,
    private readonly invites: InviteRepository,
  ) {}

  async execute(crewId: string, actorId: string): Promise<InvitePublic[]> {
    await this.access.requireAdmin(crewId, actorId);
    const invites = await this.invites.listByCrew(crewId);
    return invites.filter((i) => i.expiresAt > new Date()).map(toPublic);
  }
}

export class AcceptInvite {
  constructor(
    private readonly invites: InviteRepository,
    private readonly members: CrewMemberRepository,
    private readonly users: UserRepository,
  ) {}

  async execute(token: string, userId: string): Promise<{ crewId: string }> {
    const invite = await this.invites.findByToken(token);
    if (!invite) throw new InviteNotFoundError();
    if (invite.expiresAt <= new Date()) throw new InviteExpiredError();

    const user = await this.users.findById(userId);
    if (!user) throw new InviteNotFoundError();
    if (user.email.toLowerCase() !== invite.email.toLowerCase()) {
      throw new InviteEmailMismatchError();
    }

    const existing = await this.members.find(invite.crewId, userId);
    if (existing) throw new AlreadyMemberError();

    await this.members.add(invite.crewId, userId, 'member');
    // Single use: a removed member must not rejoin with the stale token.
    await this.invites.delete(invite.id);
    return { crewId: invite.crewId };
  }
}

function toPublic(invite: Invite): InvitePublic {
  return {
    id: invite.id,
    crewId: invite.crewId,
    email: invite.email,
    token: invite.token,
    expiresAt: invite.expiresAt.toISOString(),
    createdAt: invite.createdAt.toISOString(),
  };
}
