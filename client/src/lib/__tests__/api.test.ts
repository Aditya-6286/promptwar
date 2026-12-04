import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  api,
  ApiError,
  clearStoredGuestSession,
  getStoredGuestSession,
  setStoredGuestSession,
} from '../api';

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.get(key) ?? null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, value);
    },
  };
}

describe('client API error contract, guest auth headers, and recovery', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', createMemoryStorage());
    clearStoredGuestSession();
  });

  afterEach(() => {
    clearStoredGuestSession();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('preserves HTTP status and error code on ApiError', () => {
    const err = new ApiError('Gemini API key missing', 503, 'GEMINI_UNCONFIGURED');
    expect(err).toBeInstanceOf(Error);
    expect(err.message).toBe('Gemini API key missing');
    expect(err.status).toBe(503);
    expect(err.code).toBe('GEMINI_UNCONFIGURED');
  });

  it('returns parsed JSON responses on success and throws ApiError with server code on HTTP errors', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify({ careers: [{ id: 'c1', title: 'Data Analyst' }] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    const okRes = await api.getCareerCatalog();
    expect(okRes.careers).toHaveLength(1);
    expect(fetchSpy).toHaveBeenCalledWith(
      expect.stringContaining('/api/careers/catalog'),
      expect.any(Object),
    );

    fetchSpy.mockResolvedValueOnce(
      new Response(
        JSON.stringify({ error: 'Authentication required', code: 'UNAUTHORIZED' }),
        { status: 401, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    await expect(api.getProfile()).rejects.toMatchObject({
      status: 401,
      code: 'UNAUTHORIZED',
      message: 'Authentication required',
    });

    fetchSpy.mockResolvedValueOnce(
      new Response('<!doctype html><html><body>SPA Fallback</body></html>', {
        status: 200,
        headers: { 'Content-Type': 'text/html; charset=utf-8' },
      }),
    );

    await expect(api.getHealth()).rejects.toMatchObject({
      status: 502,
      code: 'INVALID_API_RESPONSE',
    });
  });

  it('sends Authorization: Guest header and transparently recovers expired guest tokens on 401', async () => {
    setStoredGuestSession({
      guestId: 'guest_aaaaaaaaaaaaaaaaaaaaaaaa',
      token: 'guest_aaaaaaaaaaaaaaaaaaaaaaaa.9999999999999.old',
      expiresAt: new Date(Date.now() + 60_000).toISOString(),
    });

    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      // 1st attempt returns 401 INVALID_TOKEN
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ error: 'Invalid or expired guest session token', code: 'INVALID_TOKEN' }),
          { status: 401, headers: { 'Content-Type': 'application/json' } },
        ),
      )
      // Recovery POST /api/guest/session issues fresh token
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            guestId: 'guest_bbbbbbbbbbbbbbbbbbbbbbbb',
            token: 'guest_bbbbbbbbbbbbbbbbbbbbbbbb.9999999999999.fresh',
            expiresAt: new Date(Date.now() + 3600_000).toISOString(),
          }),
          { status: 201, headers: { 'Content-Type': 'application/json' } },
        ),
      )
      // Retry GET /api/profile succeeds
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ account: null, profile: null }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      );

    const res = await api.getProfile();
    expect(res).toEqual({ account: null, profile: null });
    expect(fetchSpy).toHaveBeenCalledTimes(3);
    expect(fetchSpy.mock.calls[2][1]?.headers).toMatchObject({
      Authorization: 'Guest guest_bbbbbbbbbbbbbbbbbbbbbbbb.9999999999999.fresh',
    });
    expect(getStoredGuestSession()?.guestId).toBe('guest_bbbbbbbbbbbbbbbbbbbbbbbb');
  });
});
