import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import {
  isGuestUid,
  isSafeHttpUrl,
  normalizeFitScore,
  parseCommaSeparatedList,
  proficiencyToScore,
} from '@careerpilot/shared/utils';

export {
  isGuestUid,
  isSafeHttpUrl,
  normalizeFitScore,
  parseCommaSeparatedList,
  proficiencyToScore,
};

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function getCategoryBadgeVariant(category: string): 'violet' | 'blue' | 'emerald' {
  if (category === 'Technology') return 'violet';
  if (category === 'Business') return 'blue';
  return 'emerald';
}

export function formatShortDate(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatAuthError(
  err: unknown,
  fallback = 'Authentication failed. Please try again.',
): string {
  const raw = err instanceof Error ? err.message : '';
  const codeMatch = raw.match(/\((auth\/[a-z0-9-]+)\)/i);
  const code = codeMatch ? codeMatch[1].toLowerCase() : '';

  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Incorrect email or password. Double-check your credentials or reset your password.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Try signing in instead.';
    case 'auth/weak-password':
      return 'Password is too weak. Choose at least 6 characters.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Wait a moment and try again.';
    case 'auth/popup-closed-by-user':
      return 'Google sign-in window was closed before completing.';
    case 'auth/popup-blocked':
      return 'Your browser blocked the Google sign-in popup. Allow popups for this site and try again.';
    case 'auth/operation-not-allowed':
      return 'This sign-in provider is not enabled yet in Firebase Authentication.';
    case 'auth/unauthorized-domain':
      return 'This domain is not authorized in Firebase Authentication settings.';
    default:
      return raw || fallback;
  }
}
