import { useEffect, useState } from 'react';
import { PANELS, panelState, type PanelDef, type PanelState } from '../truth';

/**
 * TruthBoard — `#/truth`, the Truth wing (plan 449 Step 5). Visibly separate from the carved board: it measures
 * nothing. Each panel names the ONE store it reads and the job that writes it, shows when it was last written, goes
 * red past 24 hours, says "absent" when the owner has written nothing, and says "named, not built" — with no number —
 * when no writer exists yet. The only doors rung are the panels' own declared ones.
 */
interface Loaded { state: PanelState; body: unknown }

async function load(p: PanelDef): Promise<Loaded> {
  if (!p.store) return { state: panelState(p, null, Date.now()), body: null };
  try {
    const r = await fetch(p.door, { cache: 'no-store' });
    if (!r.ok) return { state: { state: 'absent' }, body: null };
    const d = (await r.json()) as Record<string, unknown>;
    const at = (d.written_at ?? d.generated_at) as string | undefined;
    return { state: panelState(p, at, Date.now()), body: d };
  } catch {
    return { state: { state: 'absent' }, body: null };
  }
}

function Rows({ p, body }: { p: PanelDef; body: unknown }) {
  const d = (body ?? {}) as { rows?: Array<{ system?: string; claim?: string; verdict?: string; output?: string }>; ledger?: { landed?: string[] } };
  if (p.id === 'lore-audit') {
    return (
      <table className="tick-table">
        <thead><tr><th>system</th><th>claim</th><th>verdict</th></tr></thead>
        <tbody>
          {(d.rows ?? []).map((r, i) => (
            <tr key={i}><td className="mono">{r.system}</td><td>{r.claim}</td><td className="mono">{(r.verdict ?? '').toLowerCase()}</td></tr>
          ))}
        </tbody>
      </table>
    );
  }
  if (p.id === 'landed') {
    const rows = d.ledger?.landed ?? [];
    return <p className="mono dim" style={{ fontSize: '.72rem' }}>{rows.length} landed · latest: {rows.slice(-5).join(' · ') || '—'}</p>;
  }
  return null;
}

export default function TruthBoard() {
  const [got, setGot] = useState<Record<string, Loaded>>({});
  useEffect(() => {
    let live = true;
    void Promise.all(PANELS.map(async (p) => [p.id, await load(p)] as const)).then((rows) => live && setGot(Object.fromEntries(rows)));
    return () => {
      live = false;
    };
  }, []);

  return (
    <>
      <header className="shead">
        <p className="skicker"><span aria-hidden="true">ᛉ</span> the truth · what the house says against what it does</p>
        <h1>the truth</h1>
        <p className="ssub">every panel is one owner's dated record — the hall measures nothing</p>
      </header>
      {PANELS.map((p) => {
        const g = got[p.id];
        const st = g?.state;
        return (
          <section className="panel truth-panel" key={p.id} data-panel={p.id} data-state={st?.state ?? 'loading'}>
            <div className="panel-head">
              <div className="panel-title">{p.title}</div>
              {st?.state === 'fresh' && <span className="truth-badge ok">written {st.writtenAt}</span>}
              {st?.state === 'stale' && <span className="truth-badge red">STALE — last written {st.writtenAt}</span>}
              {st?.state === 'absent' && <span className="truth-badge red">absent — the writer has written nothing</span>}
              {st?.state === 'named' && <span className="truth-badge dim">named, not built</span>}
            </div>
            <div className="panel-body">
              <p className="mono dim" style={{ fontSize: '.68rem', margin: '0 0 .5rem' }}>
                {p.store ? <>store: {p.store} · writer: {p.writer}</> : <>waiting on: {p.waiting}</>}
              </p>
              {st && st.state !== 'named' && st.state !== 'absent' && <Rows p={p} body={g?.body} />}
            </div>
          </section>
        );
      })}
    </>
  );
}
