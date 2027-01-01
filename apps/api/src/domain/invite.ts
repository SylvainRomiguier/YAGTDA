/** Invite domain — no I/O imports (AGENTS.md §2). */

export interface Invite {
  id: string;
  crewId: string;
  email: string;
  token: string;
  expiresAt: Date;
  createdAt: Date;
}

export class InviteNotFoundError extends Error {
  constructor() {
    super('Invite not found');
    this.name = 'InviteNotFoundError';
  }
}

export class InviteExpiredError extends Error {
  constructor() {
    super('Invite has expired');
    this.name = 'InviteExpiredError';
  }
}

export class AlreadyMemberError extends Error {
  constructor() {
    super('User is already a member of this crew');
    this.name = 'AlreadyMemberError';
  }
}

export class InviteEmailMismatchError extends Error {
  constructor() {
    super('This invite was issued for a different email address');
    this.name = 'InviteEmailMismatchError';
  }
}
