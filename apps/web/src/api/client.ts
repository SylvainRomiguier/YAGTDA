import { z } from 'zod';

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

interface ApiFetchOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: unknown;
  /** zod schema the response must match — catches contract drift at runtime. */
  schema?: z.ZodType;
}

/** The auth store injects the in-memory access token; the client never stores it. */
let accessToken: () => string | null = () => null;
let refreshOnce: () => Promise<boolean> = async () => false;

export function setTokenProviders(tokens: {
  get: () => string | null;
  refreshOnce: () => Promise<boolean>;
}): void {
  accessToken = tokens.get;
  refreshOnce = tokens.refreshOnce;
}

/** Typed fetch client for /api/v1. Cookies (refresh token) ride along via credentials. */
export async function apiFetch<T = unknown>(path: string, options: ApiFetchOptions = {}): Promise<T> {
  const response = await send(path, options);

  // Access token expired mid-session: refresh once via the httpOnly cookie, then retry.
  if (response.status === 401 && !path.startsWith('/auth/')) {
    if (await refreshOnce()) return apiFetch<T>(path, options);
  }

  const payload: unknown = response.status === 204 ? null : await response.json();

  if (!response.ok) {
    const error = (payload as { error?: { code?: string; message?: string } } | null)?.error;
    throw new ApiError(
      response.status,
      error?.code ?? 'unknown_error',
      error?.message ?? response.statusText,
    );
  }

  if (options.schema) {
    return options.schema.parse(payload) as T;
  }
  return payload as T;
}

function send(path: string, options: ApiFetchOptions): Promise<Response> {
  const token = accessToken();
  const headers: Record<string, string> = {};
  if (options.body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;
  return fetch(`/api/v1${path}`, {
    method: options.method ?? 'GET',
    credentials: 'include',
    headers: Object.keys(headers).length > 0 ? headers : undefined,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });
}
