import { describe, expect, it } from 'vitest';
import { formatShortDate, proficiencyToScore } from '../utils';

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
});
