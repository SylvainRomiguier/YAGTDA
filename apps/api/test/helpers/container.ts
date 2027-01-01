import type { FastifyInstance } from 'fastify';

import { CreateInvite, ListInvites, AcceptInvite } from '../../src/application/use-cases/invite-use-cases.js';
import { CreateProject, DeleteProject, GetProject, ListProjects, UpdateProject } from '../../src/application/use-cases/project-use-cases.js';
import type { ProjectRepository } from '../../src/application/project-ports.js';
import type { Project } from '../../src/domain/project.js';
import { CreateTicket, DeleteTicket, ListTickets, MoveTicket, UpdateTicket } from '../../src/application/use-cases/ticket-use-cases.js';
import type { TicketCreateData, TicketRepository } from '../../src/application/ticket-ports.js';
import type { TicketFilters } from '@yagtda/shared';
import type { Ticket } from '../../src/domain/ticket.js';
import { CreateEpic, DeleteEpic, ListEpics, UpdateEpic } from '../../src/application/use-cases/epic-use-cases.js';
import type { EpicRepository } from '../../src/application/epic-ports.js';
import type { Epic } from '../../src/domain/epic.js';
import { CreateSprint, ListSprints, UpdateSprint } from '../../src/application/use-cases/sprint-use-cases.js';
import type { SprintRepository } from '../../src/application/sprint-ports.js';
import type { Sprint } from '../../src/domain/sprint.js';
import type { InviteRepository } from '../../src/application/invite-ports.js';
import type { Invite } from '../../src/domain/invite.js';
import type { CrewMemberRepository, CrewRepository } from '../../src/application/crew-ports.js';
import type { Crew, CrewMembership, CrewRole } from '../../src/domain/crew.js';
import type { AppContainer } from '../../src/config/container.js';
import {
  type PasswordHasher,
  type RefreshTokenRepository,
  type UserRepository,
} from '../../src/application/ports.js';
import type { User } from '../../src/domain/user.js';
import { JwtTokenService } from '../../src/infrastructure/security/jwt-token-service.js';
import { RegisterUser } from '../../src/application/use-cases/register-user.js';
import { LoginUser } from '../../src/application/use-cases/login-user.js';
import { RefreshSession } from '../../src/application/use-cases/refresh-session.js';
import { LogoutSession } from '../../src/application/use-cases/logout-session.js';
import { GetMe } from '../../src/application/use-cases/get-me.js';
import { SessionIssuer } from '../../src/application/services/session-issuer.js';
import {
  CrewAccess,
  CreateCrew,
  DeleteCrew,
  GetCrew,
  ListMembers,
  ListMyCrews,
  RemoveMember,
  UpdateCrew,
} from '../../src/application/use-cases/crew-use-cases.js';

export const SECRET = new TextEncoder().encode('test-secret-0123456789');

export class InMemoryCrews implements CrewRepository {
  crews = new Map<string, Crew>();
  private seq = 0;
  async findById(id: string) {
    return this.crews.get(id) ?? null;
  }
  async create(name: string) {
    const crew: Crew = {
      id: `00000000-0000-4000-8000-${String(++this.seq).padStart(12, '0')}`,
      name,
      createdAt: new Date(),
    };
    this.crews.set(crew.id, crew);
    return crew;
  }
  async update(id: string, name: string) {
    const crew = this.crews.get(id)!;
    crew.name = name;
    return crew;
  }
  async delete(id: string) {
    this.crews.delete(id);
  }
}

export class InMemoryCrewMembers implements CrewMemberRepository {
  members: CrewMembership[] = [];
  async find(crewId: string, userId: string) {
    return this.members.find((m) => m.crewId === crewId && m.userId === userId) ?? null;
  }
  async listByCrew(crewId: string) {
    return this.members.filter((m) => m.crewId === crewId);
  }
  async listByUser(userId: string) {
    return this.members.filter((m) => m.userId === userId);
  }
  async add(crewId: string, userId: string, role: CrewRole) {
    const membership: CrewMembership = { crewId, userId, role, joinedAt: new Date() };
    this.members.push(membership);
    return membership;
  }
  async remove(crewId: string, userId: string) {
    this.members = this.members.filter((m) => !(m.crewId === crewId && m.userId === userId));
  }
  async countAdmins(crewId: string) {
    return this.members.filter((m) => m.crewId === crewId && m.role === 'admin').length;
  }
}

export class InMemoryUsers implements UserRepository {
  users = new Map<string, User>();
  async findByEmail(email: string) {
    return [...this.users.values()].find((u) => u.email === email) ?? null;
  }
  async findById(id: string) {
    return this.users.get(id) ?? null;
  }
  async findByIds(ids: string[]) {
    return ids.map((id) => this.users.get(id)).filter((u): u is User => u !== undefined);
  }
  async create(data: { email: string; passwordHash: string; displayName: string }) {
    const user: User = {
      id: `00000000-0000-4000-8000-${String(this.users.size + 1).padStart(12, '0')}`,
      createdAt: new Date(),
      ...data,
    };
    this.users.set(user.id, user);
    return user;
  }
}

export class PlainHasher implements PasswordHasher {
  async hash(plain: string) {
    return `h:${plain}`;
  }
  async compare(plain: string, hashed: string) {
    return hashed === `h:${plain}`;
  }
}

export class InMemoryRefreshTokens implements RefreshTokenRepository {
  tokens = new Map<string, { userId: string; expiresAt: Date; revoked: boolean }>();
  async create(userId: string, tokenHash: string, expiresAt: Date) {
    this.tokens.set(tokenHash, { userId, expiresAt, revoked: false });
  }
  async findValidByHash(tokenHash: string) {
    const t = this.tokens.get(tokenHash);
    if (!t || t.revoked || t.expiresAt <= new Date()) return null;
    return { userId: t.userId, expiresAt: t.expiresAt };
  }
  async revoke(tokenHash: string) {
    const t = this.tokens.get(tokenHash);
    if (t) t.revoked = true;
  }
}

export class InMemoryInvites implements InviteRepository {
  invites: Invite[] = [];
  private seq = 0;
  async findByToken(token: string) {
    return this.invites.find((i) => i.token === token) ?? null;
  }
  async listByCrew(crewId: string) {
    return this.invites.filter((i) => i.crewId === crewId);
  }
  async create(crewId: string, email: string, token: string, expiresAt: Date) {
    const invite: Invite = {
      id: `00000000-0000-4000-8000-${String(++this.seq).padStart(12, '0')}`,
      crewId,
      email,
      token,
      expiresAt,
      createdAt: new Date(),
    };
    this.invites.push(invite);
    return invite;
  }
  async delete(id: string) {
    this.invites = this.invites.filter((i) => i.id !== id);
  }
}

export class InMemoryProjects implements ProjectRepository {
  projects: Project[] = [];
  private seq = 0;
  async findById(id: string) {
    return this.projects.find((p) => p.id === id) ?? null;
  }
  async listByCrew(crewId: string) {
    return this.projects.filter((p) => p.crewId === crewId);
  }
  async create(data: { crewId: string; name: string; color?: string; description?: string }) {
    const project: Project = {
      id: `00000000-0000-4000-8000-${String(++this.seq).padStart(12, '0')}`,
      crewId: data.crewId,
      name: data.name,
      color: data.color ?? null,
      description: data.description ?? null,
      createdAt: new Date(),
    };
    this.projects.push(project);
    return project;
  }
  async update(id: string, data: { name?: string; color?: string; description?: string }) {
    const project = this.projects.find((p) => p.id === id)!;
    Object.assign(project, data);
    return project;
  }
  async delete(id: string) {
    this.projects = this.projects.filter((p) => p.id !== id);
  }
}

export class InMemoryTickets implements TicketRepository {
  tickets: Ticket[] = [];
  private seq = 0;
  async findById(id: string) {
    return this.tickets.find((t) => t.id === id) ?? null;
  }
  async listByProject(projectId: string, filters: TicketFilters) {
    return this.tickets
      .filter((t) => t.projectId === projectId)
      .filter((t) => !filters.status || t.status === filters.status)
      .filter((t) => !filters.assignee || t.assigneeId === filters.assignee)
      .filter((t) => !filters.epic || t.epicId === filters.epic)
      .filter((t) => !filters.sprint || t.sprintId === filters.sprint)
      .sort((a, b) => a.position - b.position);
  }
  async create(data: TicketCreateData) {
    const projectTickets = this.tickets.filter((t) => t.projectId === data.projectId);
    const now = new Date();
    const ticket: Ticket = {
      id: `00000000-0000-4000-8000-${String(++this.seq).padStart(12, '0')}`,
      projectId: data.projectId,
      number: projectTickets.length + 1,
      title: data.title,
      description: data.description ?? null,
      type: data.type,
      status: data.status,
      priority: data.priority,
      estimateHours: data.estimateHours ?? null,
      assigneeId: data.assigneeId ?? null,
      epicId: data.epicId ?? null,
      sprintId: data.sprintId ?? null,
      position: projectTickets.length + 1,
      createdAt: now,
      updatedAt: now,
    };
    this.tickets.push(ticket);
    return ticket;
  }
  async update(id: string, data: Partial<Omit<Ticket, 'id' | 'projectId' | 'number' | 'createdAt'>>) {
    const ticket = this.tickets.find((t) => t.id === id)!;
    Object.assign(ticket, data, { updatedAt: new Date() });
    return ticket;
  }
  async delete(id: string) {
    this.tickets = this.tickets.filter((t) => t.id !== id);
  }
}

export class InMemoryEpics implements EpicRepository {
  epics: Epic[] = [];
  private seq = 0;
  async findById(id: string) {
    return this.epics.find((e) => e.id === id) ?? null;
  }
  async listByProject(projectId: string) {
    return this.epics.filter((e) => e.projectId === projectId);
  }
  async create(data: { projectId: string; name: string; color?: string; icon?: string }) {
    const epic: Epic = {
      id: `00000000-0000-4000-8000-${String(++this.seq).padStart(12, '0')}`,
      projectId: data.projectId,
      name: data.name,
      color: data.color ?? null,
      icon: data.icon ?? null,
      createdAt: new Date(),
    };
    this.epics.push(epic);
    return epic;
  }
  async update(id: string, data: { name?: string; color?: string; icon?: string }) {
    const epic = this.epics.find((e) => e.id === id)!;
    Object.assign(epic, data);
    return epic;
  }
  async delete(id: string) {
    this.epics = this.epics.filter((e) => e.id !== id);
  }
}

export class InMemorySprints implements SprintRepository {
  sprints: Sprint[] = [];
  private seq = 0;
  async findById(id: string) {
    return this.sprints.find((s) => s.id === id) ?? null;
  }
  async listByProject(projectId: string) {
    return this.sprints.filter((s) => s.projectId === projectId);
  }
  async findActive(projectId: string) {
    return this.sprints.find((s) => s.projectId === projectId && s.status === 'active') ?? null;
  }
  async create(data: { projectId: string; name: string; startsOn?: string | null; endsOn?: string | null }) {
    const sprint: Sprint = {
      id: `00000000-0000-4000-8000-${String(++this.seq).padStart(12, '0')}`,
      projectId: data.projectId,
      name: data.name,
      startsOn: data.startsOn ?? null,
      endsOn: data.endsOn ?? null,
      status: 'planned',
      createdAt: new Date(),
    };
    this.sprints.push(sprint);
    return sprint;
  }
  async update(id: string, data: { name?: string; startsOn?: string | null; endsOn?: string | null; status?: Sprint['status'] }) {
    const sprint = this.sprints.find((s) => s.id === id)!;
    Object.assign(sprint, data);
    return sprint;
  }
}

export function buildCrewParts(userRepo: UserRepository = new InMemoryUsers()) {
  const crewRepo = new InMemoryCrews();
  const crewMemberRepo = new InMemoryCrewMembers();
  const crewAccess = new CrewAccess(crewRepo, crewMemberRepo);
  const inviteRepo = new InMemoryInvites();
  const projectRepo = new InMemoryProjects();
  const ticketRepo = new InMemoryTickets();
  const epicRepo = new InMemoryEpics();
  const sprintRepo = new InMemorySprints();
  return {
    userRepo,
    crewRepo,
    crewMemberRepo,
    crewAccess,
    createCrew: new CreateCrew(crewRepo, crewMemberRepo),
    listMyCrews: new ListMyCrews(crewRepo, crewMemberRepo),
    getCrew: new GetCrew(crewRepo, crewMemberRepo),
    updateCrew: new UpdateCrew(crewAccess, crewRepo),
    deleteCrew: new DeleteCrew(crewAccess, crewRepo),
    listMembers: new ListMembers(crewAccess, crewMemberRepo, userRepo),
    removeMember: new RemoveMember(crewAccess, crewMemberRepo),
    inviteRepo,
    createInvite: new CreateInvite(crewAccess, inviteRepo),
    listInvites: new ListInvites(crewAccess, inviteRepo),
    acceptInvite: new AcceptInvite(inviteRepo, crewMemberRepo, userRepo),
    projectRepo,
    createProject: new CreateProject(crewAccess, projectRepo),
    listProjects: new ListProjects(crewAccess, projectRepo),
    getProject: new GetProject(crewAccess, projectRepo),
    updateProject: new UpdateProject(crewAccess, projectRepo),
    deleteProject: new DeleteProject(crewAccess, projectRepo),
    ticketRepo,
    createTicket: new CreateTicket(crewAccess, projectRepo, crewMemberRepo, ticketRepo, epicRepo, sprintRepo),
    listTickets: new ListTickets(crewAccess, projectRepo, ticketRepo),
    updateTicket: new UpdateTicket(crewAccess, projectRepo, crewMemberRepo, ticketRepo, epicRepo, sprintRepo),
    moveTicket: new MoveTicket(crewAccess, projectRepo, ticketRepo),
    deleteTicket: new DeleteTicket(crewAccess, projectRepo, ticketRepo),
    epicRepo,
    createEpic: new CreateEpic(crewAccess, projectRepo, epicRepo),
    listEpics: new ListEpics(crewAccess, projectRepo, epicRepo),
    updateEpic: new UpdateEpic(crewAccess, projectRepo, epicRepo),
    deleteEpic: new DeleteEpic(crewAccess, projectRepo, epicRepo),
    sprintRepo,
    createSprint: new CreateSprint(crewAccess, projectRepo, sprintRepo),
    listSprints: new ListSprints(crewAccess, projectRepo, sprintRepo),
    updateSprint: new UpdateSprint(crewAccess, projectRepo, sprintRepo),
  };
}

export function buildTestContainer(): AppContainer {
  const userRepo = new InMemoryUsers();
  const refreshTokenRepo = new InMemoryRefreshTokens();
  const tokenService = new JwtTokenService(SECRET, '15m', 30);
  const hasher = new PlainHasher();
  const issuer = new SessionIssuer(tokenService, refreshTokenRepo);
  return {
    refreshTokenRepo,
    hasher,
    tokenService,
    registerUser: new RegisterUser(userRepo, hasher, issuer),
    loginUser: new LoginUser(userRepo, hasher, issuer),
    refreshSession: new RefreshSession(userRepo, refreshTokenRepo, tokenService, issuer),
    logoutSession: new LogoutSession(refreshTokenRepo, tokenService),
    getMe: new GetMe(userRepo),
    ...buildCrewParts(userRepo), // includes userRepo
  };
}

export const testEnv = {
  NODE_ENV: 'test' as const,
  PORT: 0,
  DATABASE_URL: 'postgres://unused:***@localhost:1/unused',
  JWT_SECRET: 'test-secret-0123456789',
  ACCESS_TOKEN_TTL: '15m',
  REFRESH_TOKEN_TTL_DAYS: 30,
};

export const registerBody = { email: 'ada@example.com', password: 'password1', displayName: 'Ada' };

export async function tokenFor(app: FastifyInstance, body = registerBody) {
  const res = await app.inject({ method: 'POST', url: '/api/v1/auth/register', payload: body });
  return res.json().accessToken as string;
}
