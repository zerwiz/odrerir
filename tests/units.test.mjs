// units.test.mjs — the pure rules of the hall, and the "one door each" law (plan 449 Steps 1, 3, 5).
//   node --test tests/units.test.mjs        (Node strips the TypeScript types itself)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { feedAge, STALE_AFTER_MS } from '../src/board-age.ts';
import { PANELS, panelDeclared, panelState } from '../src/truth.ts';
import { fetchPlan, fetchPlans, PLANS_DOOR } from '../src/plans.ts';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const src = (f) => fs.readFileSync(path.join(ROOT, 'src', f), 'utf8');
const NOW = Date.parse('2026-12-25T12:00:00Z');

test('a feed written within 24 hours is live, older is STALE with its time, junk is unreadable', () => {
  assert.equal(feedAge('2026-12-25T11:00:00Z', NOW).state, 'live');
  assert.equal(feedAge(new Date(NOW - STALE_AFTER_MS).toISOString(), NOW).state, 'live');
  const s = feedAge('2026-12-22T10:00:00Z', NOW);
  assert.equal(s.state, 'stale');
  assert.match(s.label, /^STALE — last written 2026-12-22 10:00Z$/);
  assert.equal(feedAge(undefined, NOW).state, 'unreadable');
  assert.equal(feedAge('not a time', NOW).state, 'unreadable');
});

test('every Truth panel declares a store, a door and a writer — or says what it waits on', () => {
  assert.ok(PANELS.length >= 6);
  for (const p of PANELS) assert.ok(panelDeclared(p), `panel ${p.id} declares neither a store and writer nor what it waits on`);
  assert.equal(panelDeclared({ id: 'x', title: 'x', store: '', door: '', writer: '' }), false, 'a panel with no store and no reason fails');
  assert.equal(panelDeclared({ id: 'x', title: 'x', store: 's', door: '', writer: 'w' }), false, 'a store without its door fails');
});

test('panel freshness: fresh, stale past 24 hours, absent with no file, named with no writer', () => {
  const lore = PANELS.find((p) => p.id === 'lore-audit');
  assert.equal(panelState(lore, '2026-12-25T01:00:00Z', NOW).state, 'fresh');
  assert.equal(panelState(lore, '2026-12-18T01:00:00Z', NOW).state, 'stale');
  assert.equal(panelState(lore, null, NOW).state, 'absent');
  assert.equal(panelState(lore, 'garbage', NOW).state, 'absent');
  const unbuilt = PANELS.find((p) => p.id === 'tokens');
  assert.equal(panelState(unbuilt, '2026-12-25T11:00:00Z', NOW).state, 'named', 'no writer: never a number, whatever a file says');
});

test('the plans board rings ONE door (the gate ledger) and pages past 200', async () => {
  const rung = [];
  const ledger = Array.from({ length: 1203 }, (_, i) => ({ n: 1203 - i, slug: `p${i}`, title: `t${i}`, state: 'open' }));
  const fake = async (url) => {
    rung.push(url);
    const u = new URL(url, 'http://x');
    if (/^\/api\/plans\/\d+$/.test(u.pathname)) return { ok: true, json: async () => ({ n: 7, plans: [{ n: 7, body: '# 7' }] }) };
    const offset = Number(u.searchParams.get('offset')), limit = Number(u.searchParams.get('limit'));
    return { ok: true, json: async () => ({ total: ledger.length, count: ledger.length, offset, limit, plans: ledger.slice(offset, offset + limit) }) };
  };
  const list = await fetchPlans(fake);
  assert.equal(list.plans.length, 1203, 'N plans in the ledger show N rows');
  assert.equal(list.total, 1203);
  assert.equal((await fetchPlan(fake, 7)).plans[0].body, '# 7');
  assert.ok(rung.length >= 4 && rung.every((u) => u.startsWith(PLANS_DOOR)), `every call is the plans door: ${rung.join(', ')}`);
});

test('the plans board source names no Skuld plans tool and no create form; tickets name no plans tool', () => {
  const plans = src('components/PlansBoard.tsx');
  assert.doesNotMatch(plans, /skuldCall|skuldInit|plans_list|plans_get|plans_create|\+ new plan/);
  assert.match(plans, /NEW_PLAN_LINE/, 'the copyable line replaces the dead create door');
  const tickets = src('components/TicketsBoard.tsx');
  assert.doesNotMatch(tickets, /plans_(list|get|create)/);
});

test('each route reads only its named doors (source allow-list)', () => {
  const fetches = (f) => [...src(f).matchAll(/(?:fetch|readDoor(?:<[^>]*>)?)\(\s*['`"]([^'`"$]+)/g)].map((m) => m[1].split('?')[0]);
  const near = new Set(fetches('components/NearBoard.tsx'));
  for (const d of near) assert.ok(['/api/core-four', '/api/context', '/api/pending', '/api/agents', '/api/worktrees'].includes(d), `NearBoard rings an unnamed door: ${d}`);
  assert.ok(!near.has('/api/rank'), 'the near loop no longer asks for a ranking');
  assert.deepEqual([...new Set(fetches('components/LivehallBoard.tsx'))], ['/livehall.json']);
  assert.deepEqual([...new Set(fetches('components/TruthBoard.tsx'))].sort(), []); // it fetches `p.door`, declared in truth.ts
  const doors = PANELS.map((p) => p.door).filter(Boolean);
  for (const d of doors) assert.ok(['/truth/lore-audit.json', '/livehall.json'].includes(d), `Truth panel door ${d} is not a declared owner file`);
});

test('no jev vendor, no rank call, and nothing public or tunnelled in the app contract', () => {
  assert.equal(fs.existsSync(path.join(ROOT, 'src/vendor')), false);
  for (const f of ['components/NearBoard.tsx', 'components/CardView.tsx']) assert.doesNotMatch(src(f), /vendor\/jev|\/api\/rank/);
  const app = fs.readFileSync(path.join(ROOT, 'app.yaml'), 'utf8');
  assert.doesNotMatch(app, /tunnel|https?:\/\/(?!127\.0\.0\.1|localhost)/i, 'app.yaml names no tunnel or public host');
  assert.match(fs.readFileSync(path.join(ROOT, 'vite.config.ts'), 'utf8'), /HALL_HOST = process\.env\.ODRERIR_HOST \?\? '127\.0\.0\.1'/);
});
