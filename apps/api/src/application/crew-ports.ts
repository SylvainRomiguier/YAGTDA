import type { Crew, CrewMembership, CrewRole } from '../domain/crew.js';

export interface CrewRepository {
  findById(id: string): Promise<Crew | null>;
  create(name: string): Promise<Crew>;
  update(id: string, name: string): Promise<Crew>;
  delete(id: string): Promise<void>;
}

export interface CrewMemberRepository {
  find(crewId: string, userId: string): Promise<CrewMembership | null>;
  listByCrew(crewId: string): Promise<CrewMembership[]>;
  listByUser(userId: string): Promise<CrewMembership[]>;
  add(crewId: string, userId: string, role: CrewRole): Promise<CrewMembership>;
  remove(crewId: string, userId: string): Promise<void>;
  countAdmins(crewId: string): Promise<number>;
}
