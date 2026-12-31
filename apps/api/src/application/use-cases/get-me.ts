import type { PublicUser } from '@yagtda/shared';

import type { UserRepository } from '../ports.js';
import { toPublicUser } from '../services/session-issuer.js';

export class GetMe {
  constructor(private readonly users: UserRepository) {}

  async execute(userId: string): Promise<PublicUser> {
    const user = await this.users.findById(userId);
    if (!user) throw new Error('USER_NOT_FOUND');
    return toPublicUser(user);
  }
}
