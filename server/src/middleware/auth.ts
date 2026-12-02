import type { NextFunction, Request, Response } from 'express';
import { env } from '../config/env.js';
import { getFirebaseAuth, isFirebaseAdminConfigured } from '../config/firebase.js';

export interface AuthenticatedRequest extends Request {
  user?: {
    uid: string;
    email?: string;
    isDevMode?: boolean;
  };
}

export async function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const authHeader = req.headers.authorization;
  const devUidHeader = req.headers['x-dev-uid'];

  // Explicit non-production dev bypass only when ALLOW_LOCAL_DEV_MODE=true
  if (env.allowLocalDevMode && typeof devUidHeader === 'string' && devUidHeader.trim()) {
    req.user = {
      uid: devUidHeader.trim(),
      email: typeof req.headers['x-dev-email'] === 'string' ? req.headers['x-dev-email'] : undefined,
      isDevMode: true,
    };
    next();
    return;
  }

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({
      error: 'Authentication required',
      code: 'UNAUTHORIZED',
    });
    return;
  }

  const idToken = authHeader.slice('Bearer '.length).trim();
  if (!idToken) {
    res.status(401).json({
      error: 'Missing bearer token',
      code: 'UNAUTHORIZED',
    });
    return;
  }

  const auth = getFirebaseAuth();
  if (!auth || !isFirebaseAdminConfigured()) {
    res.status(503).json({
      error: 'Authentication service is not configured on the server.',
      code: 'AUTH_UNCONFIGURED',
    });
    return;
  }

  try {
    const decoded = await auth.verifyIdToken(idToken);
    req.user = {
      uid: decoded.uid,
      email: decoded.email,
    };
    next();
  } catch {
    res.status(401).json({
      error: 'Invalid or expired authentication token',
      code: 'INVALID_TOKEN',
    });
  }
}
