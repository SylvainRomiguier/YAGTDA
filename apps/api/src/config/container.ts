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
import { RegisterUser } from '../application/use-cases/register-user.js';
import { GetMe } from '../application/use-cases/get-me.js';
import { SessionIssuer } from '../application/services/session-issuer.js';
import { BcryptHasher } from '../infrastructure/security/bcrypt-hasher.js';
import { JwtTokenService } from '../infrastructure/security/jwt-token-service.js';
import { DrizzleUserRepository } from '../infrastructure/repositories/user-repository.js';
import { DrizzleRefreshTokenRepository } from '../infrastructure/repositories/refresh-token-repository.js';
import { DrizzleCrewRepository, DrizzleCrewMemberRepository } from '../infrastructure/repositories/crew-repository.js';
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

  return {
    userRepo,
    refreshTokenRepo,
    hasher,
    tokenService,
    registerUser: new RegisterUser(userRepo, hasher, sessionIssuer),
    loginUser: new LoginUser(userRepo, hasher, sessionIssuer),
    refreshSession: new RefreshSession(userRepo, refreshTokenRepo, tokenService, sessionIssuer),
    getMe: new GetMe(userRepo),
    crewRepo,
    crewMemberRepo,
    crewAccess,
    createCrew: new CreateCrew(crewRepo, crewMemberRepo),
    listMyCrews: new ListMyCrews(crewRepo, crewMemberRepo),
    getCrew: new GetCrew(crewRepo, crewMemberRepo),
    updateCrew: new UpdateCrew(crewAccess, crewRepo),
    deleteCrew: new DeleteCrew(crewAccess, crewRepo),
    listMembers: new ListMembers(crewAccess, crewMemberRepo),
    removeMember: new RemoveMember(crewAccess, crewMemberRepo),
  };
}
