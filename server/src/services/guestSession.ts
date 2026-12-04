import crypto from 'node:crypto';
import type { GuestSession } from '@careerpilot/shared';
import { isGuestUid } from '@careerpilot/shared/utils';
import { env } from '../config/env.js';

const GUEST_SESSION_TTL_MS = 24 * 60 * 60 * 1000;

/**
 * Derives an HMAC signing secret purely in server memory.
 * Using GEMINI_API_KEY as an entropy source keeps tokens valid across
 * stateless Cloud Run container restarts/scaling when GUEST_SESSION_SECRET
 * is not explicitly provisioned, without exposing or reusing the API key itself.
 */
function resolveSigningKey(overrideSecret?: string): Buffer {
  const material =
    overrideSecret ||
    env.guestSessionSecret ||
    env.geminiApiKey ||
    'careerpilot-ephemeral-dev-guest-signing-key';
  return crypto
    .createHmac('sha256', material)
    .update('careerpilot:guest-session:v1')
    .digest();
}

function signPayload(guestId: string, expiresMs: number, signingKey: Buffer): string {
  return crypto
    .createHmac('sha256', signingKey)
    .update(`${guestId}.${expiresMs}`)
    .digest('hex');
}

/**
 * Issues a signed, time-bounded ephemeral guest session token scoped exclusively
 * to an isolated `guest_<hex>` UID that can never collide with Firebase UIDs.
 */
export function issueGuestSession(overrideSecret?: string): GuestSession {
  const guestId = `guest_${crypto.randomBytes(12).toString('hex')}`;
  const expiresMs = Date.now() + GUEST_SESSION_TTL_MS;
  const sig = signPayload(guestId, expiresMs, resolveSigningKey(overrideSecret));
  return {
    guestId,
    token: `${guestId}.${expiresMs}.${sig}`,
    expiresAt: new Date(expiresMs).toISOString(),
  };
}

/**
 * Verifies an HMAC-signed guest session token using constant-time comparison.
 * Returns the verified `guest_<hex>` UID or `null` when invalid or expired.
 */
export function verifyGuestToken(
  token: string,
  overrideSecret?: string,
): { uid: string } | null {
  const parts = token.trim().split('.');
  if (parts.length !== 3) return null;

  const [guestId, expiresRaw, providedSig] = parts;
  if (!isGuestUid(guestId)) return null;

  const expiresMs = Number(expiresRaw);
  if (!Number.isFinite(expiresMs) || expiresMs <= Date.now()) {
    return null;
  }

  if (!/^[a-f0-9]{64}$/.test(providedSig)) {
    return null;
  }

  const expectedSig = signPayload(guestId, expiresMs, resolveSigningKey(overrideSecret));
  const providedBuf = Buffer.from(providedSig, 'hex');
  const expectedBuf = Buffer.from(expectedSig, 'hex');
  if (providedBuf.length !== expectedBuf.length) {
    return null;
  }

  return crypto.timingSafeEqual(providedBuf, expectedBuf) ? { uid: guestId } : null;
}
