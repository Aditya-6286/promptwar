import { afterEach, describe, expect, it, vi } from 'vitest';
import { api, ApiError } from '../api';

describe('client API error contract & fetch wrapper', () => {
  afterEach(() => {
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
});
