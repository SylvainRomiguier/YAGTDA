import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../api/auth.js', () => ({
  me: vi.fn(),
  refresh: vi.fn(),
  login: vi.fn(),
  register: vi.fn(),
}));

import * as authApi from '../api/auth.js';
import { useAuthStore } from './auth.js';
import { ApiError } from '../api/client.js';

const user = {
  id: '11111111-1111-4111-8111-111111111111',
  email: 'ada@example.com',
  displayName: 'Ada',
  createdAt: '2026-01-01T00:00:00.000Z',
};

beforeEach(() => {
  setActivePinia(createPinia());
  vi.resetAllMocks();
});

describe('auth store', () => {
  it('bootstrap resolves the user from /me', async () => {
    vi.mocked(authApi.me).mockResolvedValue({ user });
    const auth = useAuthStore();
    await auth.bootstrap();
    expect(auth.isAuthenticated).toBe(true);
    expect(auth.user?.email).toBe('ada@example.com');
  });

  it('bootstrap falls back to cookie refresh, then logs out', async () => {
    vi.mocked(authApi.me).mockRejectedValue(new ApiError(401, 'unauthorized', 'Missing token'));
    vi.mocked(authApi.refresh).mockRejectedValue(new ApiError(401, 'invalid_credentials', 'No session'));
    const auth = useAuthStore();
    await auth.bootstrap();
    expect(auth.isAuthenticated).toBe(false);
  });

  it('login stores user and in-memory access token', async () => {
    vi.mocked(authApi.login).mockResolvedValue({ user, accessToken: 'jwt' });
    const auth = useAuthStore();
    await auth.login({ email: 'ada@example.com', password: 'password1' });
    expect(auth.isAuthenticated).toBe(true);
    expect(auth.accessToken).toBe('jwt');
  });

  it('logout clears the session', async () => {
    vi.mocked(authApi.login).mockResolvedValue({ user, accessToken: 'jwt' });
    const auth = useAuthStore();
    await auth.login({ email: 'ada@example.com', password: 'password1' });
    auth.logout();
    expect(auth.isAuthenticated).toBe(false);
    expect(auth.accessToken).toBeNull();
  });
});
