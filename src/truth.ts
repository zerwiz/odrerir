// truth.ts — the Truth wing's panels, each naming ONE store and its writer (plan 449 Step 5).
//
// The wing never measures anything: it shows the dated output of the job that owns each fact. A panel is declared here
// with its `store` (the owner's file, as the hall reads it), its `writer` (the job that writes it) and what it needs to
// paint; a panel with no writer is "named, not built" and paints no number. `panelState` is the whole freshness rule:
// present and written within 24 hours → fresh · older → stale (red) · no file → absent · no writer → named.
import { STALE_AFTER_MS } from './board-age.ts';

export interface PanelDef {
  id: string;
  title: string;
  /** the ONE store the panel reads — the owner's file; empty only for a panel with no writer */
  store: string;
  /** the door the hall fetches it through, same origin; empty for a panel with no writer */
  door: string;
  /** the job that writes the store; empty for a panel with no writer */
  writer: string;
  /** why a panel without a writer is waiting */
  waiting?: string;
}

export const PANELS: PanelDef[] = [
  {
    id: 'lore-audit',
    title: 'The lore against the tools',
    store: 'state/lore-audit/last.json',
    door: '/truth/lore-audit.json',
    writer: 'bin/records/lore-audit.sh watch (Nornir, Mondays)',
  },
  { id: 'broke', title: 'What broke, and what broke again', store: '', door: '', writer: '',
    waiting: 'the Eir ledger and hodd/reports/problems/ — until the ledger writes a dated file (plan 356 part 3)' },
  { id: 'outcomes', title: 'Outcomes and drift', store: '', door: '', writer: '',
    waiting: 'OUTCOMES.md and the drift report (plan 356 parts 1–2)' },
  { id: 'steering', title: 'Steering', store: '', door: '', writer: '', waiting: "the steering loop's store (plan 355)" },
  { id: 'tokens', title: 'Tokens', store: '', door: '', writer: '', waiting: "Andhrímnir's cost measure (plan 356 part 5)" },
  { id: 'landed', title: 'What landed', store: 'livehall.json → ledger.landed', door: '/livehall.json',
    writer: 'bin/time/nornir-job-hall-snapshot.sh (the one feed)' },
];

export type PanelState =
  | { state: 'named'; waiting: string }
  | { state: 'absent' }
  | { state: 'stale'; writtenAt: string }
  | { state: 'fresh'; writtenAt: string };

/** A panel with no declared store and no declared writer cannot be built — the test fails on it. */
export function panelDeclared(p: PanelDef): boolean {
  return Boolean(p.store && p.door && p.writer) || Boolean(!p.store && !p.door && !p.writer && p.waiting);
}

export function panelState(p: PanelDef, writtenAt: string | null | undefined, now: number): PanelState {
  if (!p.store) return { state: 'named', waiting: p.waiting ?? '' };
  const t = writtenAt ? Date.parse(writtenAt) : NaN;
  if (!Number.isFinite(t)) return { state: 'absent' };
  const iso = new Date(t).toISOString();
  return now - t > STALE_AFTER_MS ? { state: 'stale', writtenAt: iso } : { state: 'fresh', writtenAt: iso };
}
