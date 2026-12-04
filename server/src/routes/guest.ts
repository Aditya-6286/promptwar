import { Router } from 'express';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.js';
import { guestWorkspaceStore } from '../services/guestDemoData.js';
import { issueGuestSession } from '../services/guestSession.js';

export const guestRouter = Router();

/**
 * Issues a signed, isolated ephemeral guest session so judges can open and test
 * all application workflows immediately without signup/login.
 */
guestRouter.post('/session', (_req, res) => {
  const session = issueGuestSession();
  guestWorkspaceStore.getOrCreate(session.guestId);
  res.status(201).json(session);
});

/**
 * Resets ONLY the calling guest judge's isolated demo workspace back to seed state.
 */
guestRouter.post('/reset', requireAuth, (req: AuthenticatedRequest, res) => {
  if (!req.user?.isGuest) {
    res.status(403).json({
      error: 'Guest reset is only available for guest demo sessions.',
      code: 'FORBIDDEN',
    });
    return;
  }
  guestWorkspaceStore.reset(req.user.uid);
  res.json({ ok: true });
});
