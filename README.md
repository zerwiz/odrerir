# Óðrerir — the Live Hall

> The mead of poetry: what the fleet speaks, distilled.

Óðrerir is the house's own **local, read-only Live Hall**: one carved-cloth glass on what the fleet is doing now and
what the record says is true. It is not a control plane (Hlidskjalf acts), not the book's write door (Skuld owns
tickets) and not a second record. It answers on loopback only — `127.0.0.1:4322` — and has no public tunnel.

## What is in it

| Route | What it is | The ONE store or door it reads |
|---|---|---|
| `#/` | **The Live Hall** — the 2026-09-15 adoption page: topbar with `← the lore`, the tally, the smiths, the hall's call, charted / underway / landed, the footer. Normal page scroll, centred at 1180 px, four self-hosted font families. | `livehall.json` (state, below). A feed older than 24 h shows a red **STALE — last written …**; no feed shows the saga's sample and *Not connected*. |
| `#/book` | **The Book — tickets** | the Skuld MCP, through this body's gateway |
| `#/book/plans` | **The Book — plans**, read-only | the plan ledger's files, through the Hlidskjalf gate: `/api/plans`, `/api/plans/<n>`. Plans are files: cut one with `bin/records/plan.sh new <slug> --title "<title>"` |
| `#/truth` | **The Truth** — each panel is one owner's dated record; the hall measures nothing | `truth/lore-audit.json` and `livehall.json`; a panel with no writer says *named, not built* and shows no number |
| `#/near` | the near loop (on its way to Hlidskjalf, decision D-0057) | the gate's five doors; no ranking |

Everything Ymir added sits outside the adoption frame, behind the **Ymir additions** dock.

## Where the board lives

The board is **state**, not code: `${XDG_STATE_HOME:-~/.local/state}/odrerir/livehall.json`, written by Ymir's one feed
job (`bin/time/nornir-job-hall-snapshot.sh`, scheduled `@dev 08:00` on every seat that carries the app). The Truth
panels' files sit beside it in `truth/`. Each release links `public/` and `dist/livehall.json` to the state file.

## Install

```bash
npm install -g @zerwiz/ymir
ymir raise            # the Live Hall answers at :4322
```

The desktop window (`electron/`) raises a stopped hall itself, from this release's own `start.sh` (else Ymir's
`scripts/start.sh`), then opens the loopback URL; a non-loopback URL is refused.

## Tests

```bash
npm run build && npm test            # units + the headless browser layout test (1440×900 and 390×844)
bash tests/test-start-ends.sh        # start.sh never hands back to the ymir-app that launched it
bash tests/test-ensure-hall.sh       # a stopped hall is raised once, from a script that exists
bash tests/gates.test.sh             # Ymir's gate pack
```

- Home: <https://github.com/zerwiz/odrerir>
- The Lore: <https://your-ymir-host.example.org/>
- Licence: Apache-2.0 (LICENSE, NOTICE); the fonts in `src/fonts/` are SIL OFL 1.1 (`src/fonts/OFL.txt`)

## CHANGE LOG

- **2026-11-12** — this document gained a CHANGE LOG section so it carries its history (RULES/06). Its earlier history is its git log.
- **2026-12-25** — Hœnir (errand plan449-build), for the Allfather: rewrote the page to say what the app is now (adoption page + the additions + one feed), where the board state lives and the loopback rule. Was: *"The board on `:4322` — the fleet's live glass: runs, tokens, chains, and the council"*. Why: plan 449 Step 4 item 3. Source: plan 449.
