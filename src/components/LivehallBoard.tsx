import { useEffect, useRef } from 'react';
import mainRaw from '../hall/lh-main.html?raw';
import sagaRaw from '../hall/lh-saga.json?raw';
import boardJs from '../hall/lh-board.js?raw';
import { feedAge } from '../board-age';

/**
 * LivehallBoard — the hall's own board, THE SAME LAYOUT AS IT HAD on the Astro
 * page (2026-09-24 law: a port is never simplified — the original is the
 * contract). The original <main id="livehall"> markup, the saga payload, and
 * the original board script (tally strip · the dealt call with recommended
 * marks + freeform + the 512-byte queue guard · stack navigation · the carved
 * ledger thread rows · the dispatch picker · fail-closed render) are carried
 * VERBATIM via vite ?raw, and the original kit (cloth.css + livehall.css)
 * applies scoped to the page wrapper (lh-scoped.css). Read-only, always — exactly as
 * the Astro board was.
 *
 * PLAN 449: the board script is untouched. Its honesty about the feed's age is added OUTSIDE it: after the script
 * has run, this component reads `/livehall.json` itself and paints a red STALE badge beside the provenance line when
 * the feed was written more than 24 hours ago, and marks `#livehall[data-feed]` live | stale | absent (a missing
 * feed is the script's own saga sample and its "Not connected" note).
 */
export default function LivehallBoard() {
  const ran = useRef(false);

  useEffect(() => {
    if (ran.current) return; // one mount, one run of the machinery
    ran.current = true;

    const root = document.getElementById('livehall');
    if (!root) return;

    // 1. the saga payload the machinery paints first (the tale), before it
    //    reads the livehall snapshot.
    let saga = document.getElementById('lh-saga') as HTMLScriptElement | null;
    if (!saga) {
      saga = document.createElement('script');
      saga.id = 'lh-saga';
      saga.type = 'application/json';
      root.appendChild(saga);
    }
    saga.textContent = (sagaRaw.match(/<script[^>]*>([\s\S]*?)<\/script>/i) || [null, sagaRaw])[1].trim();

    // 2. the board machinery — the original IIFE, against the same ids.
    try {
      // eslint-disable-next-line no-new-func
      new Function(boardJs)();
    } catch {
      /* fail-closed: the tale and the snapshot stay unpainted, nothing crashes */
    }

    // 3. the feed's age, beside the provenance line (outside the verbatim script).
    const paint = () => {
      fetch('/livehall.json', { cache: 'no-store' })
        .then((r) => (r.ok ? r.json() : null))
        .then((feed: { generated_at?: string } | null) => {
          const age = feed ? feedAge(feed.generated_at, Date.now()) : ({ state: 'unreadable' } as const);
          root.dataset.feed = age.state === 'live' ? 'live' : age.state === 'stale' ? 'stale' : 'absent';
          let badge = document.getElementById('lh-stale');
          if (age.state !== 'stale') {
            badge?.remove();
            return;
          }
          if (!badge) {
            badge = document.createElement('span');
            badge.id = 'lh-stale';
            badge.className = 'lh-stale';
            badge.setAttribute('role', 'status');
            document.getElementById('lh-asof')?.insertAdjacentElement('beforebegin', badge);
          }
          badge.textContent = age.label;
        })
        .catch(() => {
          root.dataset.feed = 'absent';
        });
    };
    paint();
    document.getElementById('lh-refresh')?.addEventListener('click', () => setTimeout(paint, 600));
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) paint();
    });
  }, []);

  return <div className="lh-host" dangerouslySetInnerHTML={{ __html: mainRaw }} />;
}
