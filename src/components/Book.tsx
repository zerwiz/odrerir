import TicketsBoard from './TicketsBoard';
import PlansBoard from './PlansBoard';

/**
 * Book — `#/book` (tickets, from Skuld) and `#/book/plans` (the plan ledger, read-only). One header, two sources, each
 * named on screen. Separate from the adoption board: it wears the additions skin.
 */
export default function Book({ which }: { which: 'tickets' | 'plans' }) {
  return (
    <>
      <nav className="book-tabs" aria-label="the Book">
        <a href="#/book" data-here={which === 'tickets' ? '1' : undefined}>tickets — from Skuld</a>
        <a href="#/book/plans" data-here={which === 'plans' ? '1' : undefined}>plans — from the ledger</a>
      </nav>
      {which === 'tickets' ? <TicketsBoard /> : <PlansBoard />}
    </>
  );
}
