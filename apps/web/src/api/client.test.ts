import { afterEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

import { ApiError, apiFetch } from './client.js';

function mockResponse(status: number, body: unknown) {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => ({
      ok: status >= 200 && status < 300,
      status,
      statusText: 'Status',
      json: async () => body,
    })),
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('apiFetch', () => {
  it('returns zod-parsed payloads', async () => {
    mockResponse(200, { id: 1, name: 'x' });
    const result = await apiFetch('/things', { schema: z.object({ id: z.number(), name: z.string() }) });
    expect(result).toEqual({ id: 1, name: 'x' });
  });

  it('throws ApiError with the server error code on failure', async () => {
    mockResponse(409, { error: { code: 'email_already_used', message: 'Email already in use' } });
    await expect(apiFetch('/auth/register', { method: 'POST', body: {} })).rejects.toMatchObject({
      name: 'ApiError',
      status: 409,
      code: 'email_already_used',
    });
    expect(ApiError).toBeDefined();
  });

  it('sends JSON bodies and credentials', async () => {
    mockResponse(200, null);
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      statusText: 'OK',
      json: async () => null,
    }));
    await apiFetch('/auth/login', { method: 'POST', body: { email: 'a@b.c' } });
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(init.credentials).toBe('include');
    expect(init.body).toBe(JSON.stringify({ email: 'a@b.c' }));
  });
});
