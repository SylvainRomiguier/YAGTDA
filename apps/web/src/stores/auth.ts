import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import type { PublicUser } from '@yagtda/shared';

import * as authApi from '../api/auth.js';
import { ApiError, setTokenProviders } from '../api/client.js';
import { useTicketsStore } from './tickets.js';
import { useCrewsStore } from './crews.js';
import { useProjectsStore } from './projects.js';
import { useSprintsStore } from './sprints.js';

/**
 * Access token lives in memory only; the refresh token is an httpOnly cookie
 * managed by the browser (plan: Architecture Decisions).
 */
export const useAuthStore = defineStore('auth', () => {
  const user = ref<PublicUser | null>(null);
  const accessToken = ref<string | null>(null);
  const initialized = ref(false);

  const isAuthenticated = computed(() => user.value !== null);

  // The api client pulls the in-memory token and can refresh it once on 401.
  setTokenProviders({
    get: () => accessToken.value,
    refreshOnce: async () => {
      try {
        const session = await authApi.refresh();
        user.value = session.user;
        accessToken.value = session.accessToken;
        return true;
      } catch {
        user.value = null;
        accessToken.value = null;
        return false;
      }
    },
  });

  /** Called once by the router guard: try /me, fall back to cookie refresh. */
  async function bootstrap(): Promise<void> {
    if (initialized.value) return;
    try {
      const { user: me } = await authApi.me();
      user.value = me;
    } catch (error) {
      if (!(error instanceof ApiError)) throw error;
      try {
        const session = await authApi.refresh();
        user.value = session.user;
        accessToken.value = session.accessToken;
      } catch {
        user.value = null;
        accessToken.value = null;
      }
    } finally {
      initialized.value = true;
    }
  }

  async function signIn(promise: Promise<authApi.SessionResult>): Promise<void> {
    const session = await promise;
    user.value = session.user;
    accessToken.value = session.accessToken;
  }

  function login(input: Parameters<typeof authApi.login>[0]) {
    return signIn(authApi.login(input));
  }

  function register(input: Parameters<typeof authApi.register>[0]) {
    return signIn(authApi.register(input));
  }

  /** Revokes the session server-side, then clears every store so the next
   *  user never inherits stale data. */
  async function logout(): Promise<void> {
    try {
      await authApi.logout();
    } catch {
      // Best effort: local state clears even if the server call fails.
    }
    user.value = null;
    accessToken.value = null;
    useTicketsStore().$reset();
    useCrewsStore().$reset();
    useProjectsStore().$reset();
    useSprintsStore().$reset();
  }

  return { user, accessToken, initialized, isAuthenticated, bootstrap, login, register, logout };
});
