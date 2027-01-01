/** Crew domain — no I/O imports (AGENTS.md §2). */

export type CrewRole = 'admin' | 'member';

export interface Crew {
  id: string;
  name: string;
  createdAt: Date;
}

export interface CrewMembership {
  crewId: string;
  userId: string;
  role: CrewRole;
  joinedAt: Date;
}

export class CrewNotFoundError extends Error {
  constructor() {
    super('Crew not found');
    this.name = 'CrewNotFoundError';
  }
}

export class NotACrewMemberError extends Error {
  constructor() {
    super('Not a member of this crew');
    this.name = 'NotACrewMemberError';
  }
}

export class NotACrewAdminError extends Error {
  constructor() {
    super('Crew admin required');
    this.name = 'NotACrewAdminError';
  }
}

export class LastAdminError extends Error {
  constructor() {
    super('A crew must keep at least one admin');
    this.name = 'LastAdminError';
  }
}
