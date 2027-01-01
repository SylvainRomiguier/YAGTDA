import { compare, hash } from 'bcryptjs';

import type { PasswordHasher } from '../../application/ports.js';

const ROUNDS = 10;

export class BcryptHasher implements PasswordHasher {
  async hash(plain: string): Promise<string> {
    return hash(plain, ROUNDS);
  }

  async compare(plain: string, hashed: string): Promise<boolean> {
    return compare(plain, hashed);
  }
}
