export function isSafeHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function proficiencyToScore(level: string): number {
  switch (level) {
    case 'expert':
      return 100;
    case 'advanced':
      return 80;
    case 'intermediate':
      return 60;
    case 'beginner':
      return 35;
    default:
      return 10;
  }
}

export function normalizeFitScore(rawScore: number): number {
  const scaled = rawScore > 0 && rawScore <= 1 ? Math.round(rawScore * 100) : Math.round(rawScore);
  return Math.max(0, Math.min(100, scaled));
}

export function parseCommaSeparatedList(value: string): string[] {
  return value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

const GUEST_UID_PATTERN = /^guest_[a-f0-9]{24}$/;

export function isGuestUid(uid: string): boolean {
  return GUEST_UID_PATTERN.test(uid);
}
