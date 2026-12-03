import { describe, expect, it } from 'vitest';
import {
  cn,
  formatAuthError,
  formatShortDate,
  isSafeHttpUrl,
  proficiencyToScore,
} from '../utils';

describe('client utilities', () => {
  it('maps proficiency levels to numeric scores consistently', () => {
    expect(proficiencyToScore('none')).toBe(10);
    expect(proficiencyToScore('beginner')).toBe(35);
    expect(proficiencyToScore('intermediate')).toBe(60);
    expect(proficiencyToScore('advanced')).toBe(80);
    expect(proficiencyToScore('expert')).toBe(100);
  });

  it('formats ISO dates safely', () => {
    expect(formatShortDate(undefined)).toBe('—');
    expect(formatShortDate('2026-12-01T00:00:00.000Z')).toContain('2026');
  });

  it('validates safe HTTP URLs and merges Tailwind classes cleanly', () => {
    expect(isSafeHttpUrl('https://github.com/org/repo')).toBe(true);
    expect(isSafeHttpUrl('javascript:alert(1)')).toBe(false);
    expect(cn('px-2', 'px-4', 'text-sm')).toBe('px-4 text-sm');
  });

  it('maps Firebase Authentication error codes to user-friendly guidance', () => {
    expect(
      formatAuthError(new Error('Firebase: Error (auth/invalid-credential).')),
    ).toContain('Incorrect email or password');
    expect(
      formatAuthError(new Error('Firebase: Error (auth/popup-closed-by-user).')),
    ).toContain('closed before completing');
    expect(
      formatAuthError(new Error('Firebase: Error (auth/email-already-in-use).')),
    ).toContain('already exists');
    expect(formatAuthError(new Error('Custom network issue'))).toBe('Custom network issue');
  });
});
