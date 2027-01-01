import type { LoginInput } from '@yagtda/shared';

import { InvalidCredentialsError } from '../../domain/user.js';
import type { PasswordHasher, UserRepository } from '../ports.js';
import type { IssuedSession } from '../services/issued-session.js';
import type { SessionIssuer } from '../services/session-issuer.js';

export class LoginUser {
  constructor(
    private readonly users: UserRepository,
    private readonly hasher: PasswordHasher,
    private readonly sessionIssuer: SessionIssuer,
  ) {}

  async execute(input: LoginInput): Promise<IssuedSession> {
    const user = await this.users.findByEmail(input.email);
    if (!user) throw new InvalidCredentialsError();
    const valid = await this.hasher.compare(input.password, user.passwordHash);
    if (!valid) throw new InvalidCredentialsError();
    return this.sessionIssuer.issue(user);
  }
}
