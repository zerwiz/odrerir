import { useEffect, useState } from 'react';
import EmberBackground from './components/EmberBackground';
import LivehallBoard from './components/LivehallBoard';
import NearBoard from './components/NearBoard';
import Book from './components/Book';
import TruthBoard from './components/TruthBoard';

/**
 * Óðrerir — the Live Hall.
 *
 * `#/` is the ADOPTION PAGE restored (plan 449 Step 1, the 2026-09-15 page): a fixed topbar with `← the lore`, a centred
 * `main.hall-wrap#livehall` (max-width 1180 px) on the normal page scroll, and the footer — in the carved cloth, with
 * nothing painted into it that the adoption page did not have. Everything Ymir added lives OUTSIDE that frame, in its
 * own labelled "Ymir additions" dock and its own shell (`.add-*`): the Book (`#/book`, `#/book/plans`), the Truth
 * (`#/truth`) and, until it is seated in Hlidskjalf (D-0057), the near loop (`#/near`). Read-only, loopback-only.
 */
type View = 'hall' | 'book' | 'plans' | 'truth' | 'near';
function viewFromHash(): View {
  const h = window.location.hash.replace(/^#\/?/, '');
  if (h === 'book/plans' || h === 'plans') return 'plans'; // `#/plans` is the old door, kept
  if (h === 'book' || h === 'tickets') return 'book'; //    `#/tickets` is the old door, kept
  if (h === 'truth') return 'truth';
  if (h === 'near') return 'near';
  return 'hall';
}

/** Where `← the lore` leads: the operator's own setting, else this machine's own loopback. */
const LORE_URL: string = (import.meta.env.VITE_ODRERIR_LORE_URL as string | undefined) || 'http://127.0.0.1:4321/';

const ADDITIONS: { id: View; href: string; label: string }[] = [
  { id: 'book', href: '#/book', label: 'the Book · tickets' },
  { id: 'plans', href: '#/book/plans', label: 'the Book · plans' },
  { id: 'truth', href: '#/truth', label: 'the Truth' },
  { id: 'near', href: '#/near', label: 'the near loop' },
];

export default function App() {
  const [view, setView] = useState<View>(viewFromHash);
  useEffect(() => {
    const onHash = () => {
      setView(viewFromHash());
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  if (view === 'hall') {
    return (
      <div className="lh-page" data-route="hall">
        <div className="hall-top">
          <span><span className="rn">ᛈ</span>YMIR · ÓÐRERIR — THE LIVE HALL</span>
          <a className="hall-back" href={LORE_URL} rel="noopener" title="the lore" aria-label="Back to the lore">← the lore</a>
        </div>
        <LivehallBoard />
        <footer className="hall-foot">
          <div className="frule" aria-hidden="true"><span>ᚠ ᚢ ᚦ ᚨ ᚱ ᚲ ᚷ ᚹ ᚺ ᚾ ᛁ ᛇ ᛈ ᛉ ᛊ ᛏ ᛒ ᛖ ᛗ ᛚ ᛜ ᛞ ᛟ</span></div>
          <p className="hall-foot-big">One call at a time — the board is shown, not written.</p>
          <p className="hall-foot-close">a word queued here stays in this page<br />the write door stays inside the hall</p>
        </footer>
        <nav className="add-dock" aria-label="Ymir additions">
          <span className="add-dock-label">Ymir additions</span>
          {ADDITIONS.map((a) => <a key={a.id} href={a.href}>{a.label}</a>)}
        </nav>
      </div>
    );
  }

  return (
    <div className="add-shell" data-route={view}>
      <EmberBackground />
      <div className="add-top">
        <span className="add-mast"><span aria-hidden="true">ᛟ</span> YMIR ADDITIONS · ÓÐRERIR</span>
        <span className="add-links">
          <a className="add-link" href="#/">← the Live Hall</a>
          {ADDITIONS.map((a) => (
            <a key={a.id} className="add-link" href={a.href} data-here={view === a.id ? '1' : undefined}>{a.label}</a>
          ))}
        </span>
      </div>
      <main className="add-wrap">
        {view === 'book' ? <Book which="tickets" /> : view === 'plans' ? <Book which="plans" /> : view === 'truth' ? <TruthBoard /> : <NearBoard />}
      </main>
    </div>
  );
}
