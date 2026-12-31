import type { CrewRole, CrewWithRole } from '@yagtda/shared';

import {
  CrewNotFoundError,
  LastAdminError,
  NotACrewAdminError,
  NotACrewMemberError,
  type Crew,
  type CrewMembership,
} from '../../domain/crew.js';
import type { CrewMemberRepository, CrewRepository } from '../crew-ports.js';

/** Authorization guards live in use cases, not routes (spec §1). */
export class CrewAccess {
  constructor(
    private readonly crews: CrewRepository,
    private readonly members: CrewMemberRepository,
  ) {}

  async requireMember(crewId: string, userId: string): Promise<CrewMembership> {
    const crew = await this.crews.findById(crewId);
    if (!crew) throw new CrewNotFoundError();
    const membership = await this.members.find(crewId, userId);
    if (!membership) throw new NotACrewMemberError();
    return membership;
  }

  async requireAdmin(crewId: string, userId: string): Promise<CrewMembership> {
    const membership = await this.requireMember(crewId, userId);
    if (membership.role !== 'admin') throw new NotACrewAdminError();
    return membership;
  }
}

export class CreateCrew {
  constructor(
    private readonly crews: CrewRepository,
    private readonly members: CrewMemberRepository,
  ) {}

  async execute(userId: string, name: string): Promise<CrewWithRole> {
    const crew = await this.crews.create(name);
    await this.members.add(crew.id, userId, 'admin');
    return toCrewWithRole(crew, 'admin');
  }
}

export class ListMyCrews {
  constructor(
    private readonly crews: CrewRepository,
    private readonly members: CrewMemberRepository,
  ) {}

  async execute(userId: string): Promise<CrewWithRole[]> {
    const memberships = await this.members.listByUser(userId);
    const result: CrewWithRole[] = [];
    for (const m of memberships) {
      const crew = await this.crews.findById(m.crewId);
      if (crew) result.push(toCrewWithRole(crew, m.role));
    }
    return result;
  }
}

export class GetCrew {
  constructor(
    private readonly crews: CrewRepository,
    private readonly members: CrewMemberRepository,
  ) {}

  async execute(crewId: string, userId: string): Promise<CrewWithRole> {
    const membership = await new CrewAccess(this.crews, this.members).requireMember(crewId, userId);
    const crew = await this.crews.findById(crewId);
    if (!crew) throw new CrewNotFoundError();
    return toCrewWithRole(crew, membership.role);
  }
}

export class UpdateCrew {
  constructor(
    private readonly access: CrewAccess,
    private readonly crews: CrewRepository,
  ) {}

  async execute(crewId: string, userId: string, name: string): Promise<CrewWithRole> {
    const membership = await this.access.requireAdmin(crewId, userId);
    const crew = await this.crews.update(crewId, name);
    return toCrewWithRole(crew, membership.role);
  }

}

export class DeleteCrew {
  constructor(
    private readonly access: CrewAccess,
    private readonly crews: CrewRepository,
  ) {}

  async execute(crewId: string, userId: string): Promise<void> {
    await this.access.requireAdmin(crewId, userId);
    await this.crews.delete(crewId);
  }
}

export class ListMembers {
  constructor(
    private readonly access: CrewAccess,
    private readonly members: CrewMemberRepository,
  ) {}

  async execute(crewId: string, userId: string): Promise<CrewMembership[]> {
    await this.access.requireMember(crewId, userId);
    return this.members.listByCrew(crewId);
  }
}

export class RemoveMember {
  constructor(
    private readonly access: CrewAccess,
    private readonly members: CrewMemberRepository,
  ) {}

  async execute(crewId: string, actorId: string, targetUserId: string): Promise<void> {
    await this.access.requireAdmin(crewId, actorId);
    const target = await this.members.find(crewId, targetUserId);
    if (!target) throw new NotACrewMemberError();
    if (target.role === 'admin' && (await this.members.countAdmins(crewId)) <= 1) {
      throw new LastAdminError();
    }
    await this.members.remove(crewId, targetUserId);
  }
}

export function toCrewWithRole(crew: Crew, role: CrewRole): CrewWithRole {
  return {
    id: crew.id,
    name: crew.name,
    createdAt: crew.createdAt.toISOString(),
    myRole: role,
  };
}
