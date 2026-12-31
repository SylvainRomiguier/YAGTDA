import {
  loginSchema,
  publicUserSchema,
  registerSchema,
  type LoginInput,
  type PublicUser,
  type RegisterInput,
} from '@yagtda/shared';
import { z } from 'zod';

import { apiFetch } from './client.js';

const sessionSchema = z.object({
  user: publicUserSchema,
  accessToken: z.string(),
});

export interface SessionResult {
  user: PublicUser;
  accessToken: string;
}

export function register(input: RegisterInput): Promise<SessionResult> {
  return apiFetch('/auth/register', {
    method: 'POST',
    body: registerSchema.parse(input),
    schema: sessionSchema,
  });
}

export function login(input: LoginInput): Promise<SessionResult> {
  return apiFetch('/auth/login', {
    method: 'POST',
    body: loginSchema.parse(input),
    schema: sessionSchema,
  });
}

export function refresh(): Promise<SessionResult> {
  return apiFetch('/auth/refresh', { method: 'POST', schema: sessionSchema });
}

export function me(): Promise<{ user: PublicUser }> {
  return apiFetch('/auth/me', { schema: z.object({ user: publicUserSchema }) });
}
