import { drizzle } from 'drizzle-orm/node-postgres';

import type { Env } from './env.js';
import type {
  PasswordHasher,
  RefreshTokenRepository,
  TokenService,
  UserRepository,
} from '../application/ports.js';
import { LoginUser } from '../application/use-cases/login-user.js';
import { RefreshSession } from '../application/use-cases/refresh-session.js';
import { LogoutSession } from '../application/use-cases/logout-session.js';
import { RegisterUser } from '../application/use-cases/register-user.js';
import { GetMe } from '../application/use-cases/get-me.js';
import { SessionIssuer } from '../application/services/session-issuer.js';
import { BcryptHasher } from '../infrastructure/security/bcrypt-hasher.js';
import { JwtTokenService } from '../infrastructure/security/jwt-token-service.js';
import { DrizzleUserRepository } from '../infrastructure/repositories/user-repository.js';
import { DrizzleRefreshTokenRepository } from '../infrastructure/repositories/refresh-token-repository.js';
import { DrizzleCrewRepository, DrizzleCrewMemberRepository } from '../infrastructure/repositories/crew-repository.js';
import { DrizzleInviteRepository } from '../infrastructure/repositories/invite-repository.js';
import { DrizzleProjectRepository } from '../infrastructure/repositories/project-repository.js';
import { DrizzleTicketRepository } from '../infrastructure/repositories/ticket-repository.js';
import { DrizzleEpicRepository } from '../infrastructure/repositories/epic-repository.js';
import { DrizzleSprintRepository } from '../infrastructure/repositories/sprint-repository.js';
import { CreateSprint, ListSprints, UpdateSprint } from '../application/use-cases/sprint-use-cases.js';
import type { SprintRepository } from '../application/sprint-ports.js';
import { CreateEpic, DeleteEpic, ListEpics, UpdateEpic } from '../application/use-cases/epic-use-cases.js';
import type { EpicRepository } from '../application/epic-ports.js';
import { CreateTicket, DeleteTicket, ListTickets, MoveTicket, UpdateTicket } from '../application/use-cases/ticket-use-cases.js';
import type { TicketRepository } from '../application/ticket-ports.js';
import { CreateProject, DeleteProject, GetProject, ListProjects, UpdateProject } from '../application/use-cases/project-use-cases.js';
import type { ProjectRepository } from '../application/project-ports.js';
import { AcceptInvite, CreateInvite, ListInvites } from '../application/use-cases/invite-use-cases.js';
import type { InviteRepository } from '../application/invite-ports.js';
import {
  CrewAccess,
  CreateCrew,
  DeleteCrew,
  GetCrew,
  ListMembers,
  ListMyCrews,
  RemoveMember,
  UpdateCrew,
} from '../application/use-cases/crew-use-cases.js';
import type { CrewMemberRepository, CrewRepository } from '../application/crew-ports.js';
import * as schema from '../infrastructure/db/schema.js';

export interface AppContainer {
  userRepo: UserRepository;
  refreshTokenRepo: RefreshTokenRepository;
  hasher: PasswordHasher;
  tokenService: TokenService;
  registerUser: RegisterUser;
  loginUser: LoginUser;
  refreshSession: RefreshSession;
  logoutSession: LogoutSession;
  getMe: GetMe;
  crewRepo: CrewRepository;
  crewMemberRepo: CrewMemberRepository;
  crewAccess: CrewAccess;
  createCrew: CreateCrew;
  listMyCrews: ListMyCrews;
  getCrew: GetCrew;
  updateCrew: UpdateCrew;
  deleteCrew: DeleteCrew;
  listMembers: ListMembers;
  removeMember: RemoveMember;
  inviteRepo: InviteRepository;
  createInvite: CreateInvite;
  listInvites: ListInvites;
  acceptInvite: AcceptInvite;
  projectRepo: ProjectRepository;
  createProject: CreateProject;
  listProjects: ListProjects;
  getProject: GetProject;
  updateProject: UpdateProject;
  deleteProject: DeleteProject;
  ticketRepo: TicketRepository;
  createTicket: CreateTicket;
  listTickets: ListTickets;
  updateTicket: UpdateTicket;
  moveTicket: MoveTicket;
  deleteTicket: DeleteTicket;
  epicRepo: EpicRepository;
  createEpic: CreateEpic;
  listEpics: ListEpics;
  updateEpic: UpdateEpic;
  deleteEpic: DeleteEpic;
  sprintRepo: SprintRepository;
  createSprint: CreateSprint;
  listSprints: ListSprints;
  updateSprint: UpdateSprint;
}

/** Manual composition root (plan: no DI framework). Drizzle owns the pool (lazy) — safe to build without a live DB. */
export function buildContainer(env: Env): AppContainer {
  const db = drizzle(env.DATABASE_URL, { schema });

  const userRepo = new DrizzleUserRepository(db);
  const refreshTokenRepo = new DrizzleRefreshTokenRepository(db);
  const hasher = new BcryptHasher();
  const tokenService = new JwtTokenService(
    new TextEncoder().encode(env.JWT_SECRET),
    env.ACCESS_TOKEN_TTL,
    env.REFRESH_TOKEN_TTL_DAYS,
  );
  const sessionIssuer = new SessionIssuer(tokenService, refreshTokenRepo);

  const crewRepo = new DrizzleCrewRepository(db);
  const crewMemberRepo = new DrizzleCrewMemberRepository(db);
  const crewAccess = new CrewAccess(crewRepo, crewMemberRepo);
  const inviteRepo = new DrizzleInviteRepository(db);
  const projectRepo = new DrizzleProjectRepository(db);
  const ticketRepo = new DrizzleTicketRepository(db);
  const epicRepo = new DrizzleEpicRepository(db);
  const sprintRepo = new DrizzleSprintRepository(db);

  return {
    userRepo,
    refreshTokenRepo,
    hasher,
    tokenService,
    registerUser: new RegisterUser(userRepo, hasher, sessionIssuer),
    loginUser: new LoginUser(userRepo, hasher, sessionIssuer),
    refreshSession: new RefreshSession(userRepo, refreshTokenRepo, tokenService, sessionIssuer),
    logoutSession: new LogoutSession(refreshTokenRepo, tokenService),
    getMe: new GetMe(userRepo),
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
