import type { Invite } from '../domain/invite.js';

export interface InviteRepository {
  findByToken(token: string): Promise<Invite | null>;
  listByCrew(crewId: string): Promise<Invite[]>;
  create(crewId: string, email: string, token: string, expiresAt: Date): Promise<Invite>;
}
