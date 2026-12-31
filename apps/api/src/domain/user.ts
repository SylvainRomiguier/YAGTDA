/** Domain entities and errors — no I/O imports (AGENTS.md §2). */

export interface User {
  id: string;
  email: string;
  passwordHash: string;
  displayName: string;
  createdAt: Date;
}

export class EmailAlreadyUsedError extends Error {
  constructor() {
    super('Email already in use');
    this.name = 'EmailAlreadyUsedError';
  }
}

export class InvalidCredentialsError extends Error {
  constructor() {
    super('Invalid email or password');
    this.name = 'InvalidCredentialsError';
  }
}

export class InvalidSessionError extends Error {
  constructor() {
    super('Invalid or expired session');
    this.name = 'InvalidSessionError';
  }
}
