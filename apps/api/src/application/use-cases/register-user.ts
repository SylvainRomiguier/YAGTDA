import type { RegisterInput } from '@yagtda/shared';

import { EmailAlreadyUsedError } from '../../domain/user.js';
import type { PasswordHasher, UserRepository } from '../ports.js';
import type { IssuedSession } from '../services/issued-session.js';
import type { SessionIssuer } from '../services/session-issuer.js';

export class RegisterUser {
  constructor(
    private readonly users: UserRepository,
    private readonly hasher: PasswordHasher,
    private readonly sessionIssuer: SessionIssuer,
  ) {}

  async execute(input: RegisterInput): Promise<IssuedSession> {
    if (await this.users.findByEmail(input.email)) {
      throw new EmailAlreadyUsedError();
    }
    const passwordHash = await this.hasher.hash(input.password);
    const user = await this.users.create({
      email: input.email,
      passwordHash,
      displayName: input.displayName,
    });
    return this.sessionIssuer.issue(user);
  }
}
