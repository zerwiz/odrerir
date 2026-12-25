## odrerir · 2026-12-25 — the adoption page is back, and each board reads one door (plan 449)

### Why

Measured 2026-12-15 against the 2026-09-15 adoption page:

1. The page layout was gone: `body{overflow:hidden}`, a 100 vh `.hall-stage` with an inner scroll, and a board kit scoped
   to `#livehall` — whose descendant selectors (`#livehall .hall-wrap`, `.hall-top`, `.hall-foot`) cannot match
   `<main class="hall-wrap" id="livehall">` itself. So no centring, no topbar rules, no footer, no fonts.
2. A feed more than a day old still read "live".
3. The plans board had two sources and a dead create door (Skuld `plans_list` answered `LEDGER_HOME is not defined`).
4. The near loop asked a ranking door (`/api/rank`) that has never answered here, with a vendored policy the gate no
   longer imports.
5. The Electron shell's raise looked for `<app home>/scripts/start.sh`, which does not exist after the split.

### The fix

- `#/` is the adoption page: fixed topbar with `← the lore`, `main#livehall.hall-wrap` centred at 1180 px on the normal
  page scroll, the footer, and Cormorant / Newsreader / IBM Plex Mono / Noto Sans Runic self-hosted (`src/fonts/`, OFL).
  The board markup, saga and script are untouched; the kit is scoped to a page wrapper `.lh-page` that holds the topbar
  and footer as well.
- A feed older than 24 hours paints a red `STALE — last written <time>` beside the provenance line (outside the board
  script); no feed leaves the saga sample and *Not connected*.
- Everything Ymir added moved outside the frame: the **Ymir additions** dock and its own `.add-*` shell carry the Book
  (`#/book` tickets from Skuld; `#/book/plans` from the plan ledger through the gate's `/api/plans`, no create form — the
  copyable `plan.sh new` line instead), the Truth (`#/truth`) and, until Hlidskjalf seats it (D-0057), the near loop.
- The near loop no longer ranks; `src/vendor/jev` is removed.
- The Truth wing: each panel declares a store, door and writer; fresh / red past 24 h / absent / *named, not built*.
  Only the lore audit and *what landed* have writers today.
- `electron/raise.cjs`: a stopped hall is raised once from this release's own `start.sh` (no second window), else Ymir's
  `scripts/start.sh`; when neither exists nothing is spawned and the missing paths are named.

### Proof

`npm run build`; `npm test` — 7 unit checks and the headless browser test at 1440×900 and 390×844 (centred ±2 px,
scrolls to the footer, no sideways overflow, four font faces resolve, the original `#lh-*` ids, stale / absent / live
states, each additions route, Truth states); `bash tests/test-ensure-hall.sh`; `bash tests/test-start-ends.sh`.

### Still owed

Seating the near-loop screen in Hlidskjalf (D-0057) and the Truth panels whose writers do not exist yet (Eir ledger,
outcomes, steering, tokens).

## CHANGE LOG

- 2026-12-25 — Hœnir (errand plan449-build): written.
