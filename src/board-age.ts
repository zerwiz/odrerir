// board-age.ts — how old the hall's feed is, and what the board says about it (plan 449 Step 1).
//
// The feed (`livehall.json`) is written by Ymir's one hall-snapshot job. A board that shows a day-old feed as "live"
// is lying, so past 24 hours it says STALE in red beside the provenance line; with no feed at all the board script's
// own saga sample and its "Not connected" note stand. Pure and DOM-free: tests/board-age.test.mjs pins it.
export const STALE_AFTER_MS = 24 * 60 * 60 * 1000;

export type FeedAge =
  | { state: 'live'; writtenAt: string; ageMs: number }
  | { state: 'stale'; writtenAt: string; ageMs: number; label: string }
  | { state: 'unreadable' };

export function feedAge(generatedAt: unknown, now: number): FeedAge {
  const t = typeof generatedAt === 'string' ? Date.parse(generatedAt) : NaN;
  if (!Number.isFinite(t)) return { state: 'unreadable' };
  const ageMs = Math.max(0, now - t);
  const writtenAt = new Date(t).toISOString();
  if (ageMs <= STALE_AFTER_MS) return { state: 'live', writtenAt, ageMs };
  return { state: 'stale', writtenAt, ageMs, label: `STALE — last written ${writtenAt.replace('T', ' ').replace(/:\d\d\.\d+Z$/, 'Z')}` };
}
