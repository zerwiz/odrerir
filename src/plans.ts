// plans.ts — the Book's plans board reads the plan LEDGER through ONE door: Ymir's gate, `GET /api/plans` and
// `GET /api/plans/<n>` (plan 449 Step 3, folding plan 264). It never calls Skuld's plans tools: plans are files, and
// Skuld stays the write door for tickets only. `fetchImpl` is injected so a test can prove no other door is rung.
export interface PlanRow { n: number; slug: string; title: string; state: string; raw_state?: string; owner_name?: string; priority?: string }
export interface PlanList { total: number; count: number; offset: number; limit: number; plans: PlanRow[] }
export interface PlanDetail { n: number; plans: Array<PlanRow & { body: string }> }
type Fetch = (url: string) => Promise<{ ok: boolean; json(): Promise<unknown> }>;

export const PLANS_DOOR = '/api/plans';
const PAGE = 500;

/** Every plan, paged until `total` is reached (the old door stopped at 200). */
export async function fetchPlans(fetchImpl: Fetch, query: { state?: string; project?: string; q?: string } = {}): Promise<PlanList> {
  const all: PlanRow[] = [];
  let total = 0;
  let count = 0;
  for (let offset = 0; offset < 5000; offset += PAGE) {
    const qs = new URLSearchParams({ limit: String(PAGE), offset: String(offset) });
    for (const [k, v] of Object.entries(query)) if (v) qs.set(k, v);
    const r = await fetchImpl(`${PLANS_DOOR}?${qs}`);
    if (!r.ok) throw new Error('the plans door answered an error');
    const d = (await r.json()) as PlanList;
    total = d.total ?? 0;
    count = d.count ?? 0;
    all.push(...(d.plans ?? []));
    if (all.length >= count || (d.plans ?? []).length === 0) break;
  }
  return { total, count, offset: 0, limit: all.length, plans: all };
}

export async function fetchPlan(fetchImpl: Fetch, n: number): Promise<PlanDetail> {
  const r = await fetchImpl(`${PLANS_DOOR}/${n}`);
  if (!r.ok) throw new Error(`no plan ${n} in the ledger`);
  return (await r.json()) as PlanDetail;
}

/** The copyable line that replaces "+ new plan": plans are files, cut by the ledger's own door. */
export const NEW_PLAN_LINE = 'bin/records/plan.sh new <slug> --title "<title>"';
