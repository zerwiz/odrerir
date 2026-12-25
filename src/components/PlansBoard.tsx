import { useEffect, useMemo, useState } from 'react';
import { esc, stBadge } from '../board';
import { fetchPlan, fetchPlans, NEW_PLAN_LINE, PLANS_DOOR, type PlanDetail, type PlanList } from '../plans';

/**
 * PlansBoard — the roadmap, in the SAME anatomy and skin as the tickets board, reading ONE source (plan 449):
 * the plan ledger's files through the gate's door `/api/plans` (and `/api/plans/<n>` for the detail sheet). Skuld's
 * plans tools are not called, and there is no create form — plans are files, so the board shows the copyable line
 * that cuts one. Read-only.
 */

export default function PlansBoard() {
  const [list, setList] = useState<PlanList | null>(null);
  const [error, setError] = useState('');
  const [fState, setFState] = useState('');
  const [fProject, setFProject] = useState('');
  const [text, setText] = useState('');
  const [newOpen, setNewOpen] = useState(false);
  const [detail, setDetail] = useState<PlanDetail | null>(null);

  useEffect(() => {
    let live = true;
    fetchPlans((u) => fetch(u))
      .then((d) => live && setList(d))
      .catch((e: Error) => live && setError(e.message));
    return () => {
      live = false;
    };
  }, []);

  const rows = list?.plans ?? [];
  const states = useMemo(() => Array.from(new Set(rows.map((r) => r.state))).sort(), [rows]);
  const projects = useMemo(() => Array.from(new Set(rows.map((r) => r.owner_name ?? '').filter(Boolean))).sort(), [rows]);
  const visible = useMemo(
    () =>
      rows.filter(
        (r) =>
          (!fState || r.state === fState) &&
          (!fProject || r.owner_name === fProject) &&
          (!text || `${r.n} ${r.slug} ${r.title}`.toLowerCase().includes(text.toLowerCase())),
      ),
    [rows, fState, fProject, text],
  );

  return (
    <>
      <header className="shead">
        <p className="skicker"><span aria-hidden="true">ᛚ</span> the plans · the roadmap</p>
        <h1>the roadmap</h1>
        <p className="ssub">the plan ledger, read-only — each plan's own state, its body one tap away</p>
      </header>

      <section className="panel">
        <div className="panel-head">
          <div className="panel-title">
            <span className="glyph" aria-hidden="true">ᛚ</span>
            the plans{' '}
            <span className="mono dim" style={{ marginLeft: '.4rem', fontSize: '.72rem' }} data-testid="plans-count">
              {visible.length}{list && visible.length !== list.total ? ` of ${list.total}` : ''}
            </span>
          </div>
          <button type="button" className="td-act" onClick={() => setNewOpen((v) => !v)}>how to cut a plan</button>
          <span className="mono dim" style={{ fontSize: '.66rem' }} title={PLANS_DOOR}>
            source: the plan ledger files · through the gate · {list ? `${list.total} read` : error ? 'NOT read' : 'reading…'}
          </span>
        </div>
        <div className="panel-body flush">
          <div className="filters">
            <select value={fState} onChange={(e) => setFState(e.target.value)}>
              <option value="">state: any</option>
              {states.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <select value={fProject} onChange={(e) => setFProject(e.target.value)}>
              <option value="">project: any</option>
              {projects.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <input value={text} onChange={(e) => setText(e.target.value)} placeholder="find a plan" aria-label="find a plan" />
          </div>

          {newOpen && (
            <div style={{ padding: '.7rem .9rem', borderBottom: '1px solid var(--hall-steel)' }}>
              <p className="mono dim" style={{ fontSize: '.72rem', margin: '0 0 .4rem' }}>
                Plans are files, not rows: this page cannot cut one. Run this from a Ymir checkout:
              </p>
              <code className="mono" data-testid="new-plan-line" style={{ userSelect: 'all' }}>{NEW_PLAN_LINE}</code>
            </div>
          )}

          {error && <div className="msg err" role="alert">the plans door did not answer: {esc(error)}</div>}

          <table className="tick-table">
            <thead>
              <tr><th>ID</th><th>title</th><th>state</th><th>project</th></tr>
            </thead>
            <tbody>
              {!error && list && visible.length === 0 && (
                <tr><td colSpan={4} className="dim" style={{ padding: '.6rem .7rem' }}>no plan matches</td></tr>
              )}
              {visible.map((r, i) => (
                <tr key={`${r.n}-${r.slug}-${i}`} onClick={() => void fetchPlan((u) => fetch(u), r.n).then(setDetail).catch(() => setDetail(null))}>
                  <td className="mono dim">#{esc(String(r.n))}</td>
                  <td>{esc(r.title)}</td>
                  <td dangerouslySetInnerHTML={{ __html: stBadge(r.state) }} />
                  <td className="mono dim">{esc(r.owner_name || '-')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {detail && detail.plans.length > 0 && (
        <div className="ticket-detail" role="dialog" aria-modal="true">
          <div className="td-backdrop" onClick={() => setDetail(null)} />
          <div className="td-panel">
            <div className="td-head" style={{ display: 'flex', alignItems: 'center' }}>
              <span className="mono dim">plan #{esc(String(detail.n))} · {esc(detail.plans[0].state)}</span>
              <button type="button" className="td-close" onClick={() => setDetail(null)}>✕</button>
            </div>
            {detail.plans.map((p) => (
              <div key={p.slug}>
                <h2>{esc(p.title)}</h2>
                <pre className="td-desc" style={{ whiteSpace: 'pre-wrap' }}>{p.body}</pre>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
