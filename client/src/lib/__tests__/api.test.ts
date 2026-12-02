import { describe, expect, it } from 'vitest';
import { ApiError } from '../api';

describe('client API error contract', () => {
  it('preserves HTTP status and error code on ApiError', () => {
    const err = new ApiError('Gemini API key missing', 503, 'GEMINI_UNCONFIGURED');
    expect(err).toBeInstanceOf(Error);
    expect(err.message).toBe('Gemini API key missing');
    expect(err.status).toBe(503);
    expect(err.code).toBe('GEMINI_UNCONFIGURED');
  });
});
