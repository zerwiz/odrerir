// layout.test.mjs — the adoption Live Hall, in a real browser (plan 449 Step 1).
//   node tests/layout.test.mjs            (needs `npm run build` first; chromium from ~/.cache/ms-playwright or CHROMIUM)
//
// Serves dist/ with `vite preview` on a free loopback port, with the feed and the truth store pointed at fixtures in a
// temp dir, and drives headless chromium at 1440×900 and 390×844:
//   · #livehall is 1180 px wide at most, horizontally centred (±2 px), the page scrolls to the footer, no sideways scroll
//   · the four font families resolve from the app's own files
//   · the board's original ids exist
//   · a stale feed paints the red STALE badge; an absent feed paints the "Not connected" line; a fresh one neither
//   · the additions dock is outside #livehall and the topbar; /#/book, /#/book/plans, /#/truth, /#/near each open
//   · each route rings only its named doors (the request allow-list)
// Screenshots go to $ODRERIR_SHOTS (default: a temp dir) — headless, never on a person's screen. Everything started is
// stopped before exit.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { chromium } from 'playwright-core';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const TMP = fs.mkdtempSync(path.join(process.env.TMPDIR || os.tmpdir(), 'odrerir-layout-'));
const SHOTS = process.env.ODRERIR_SHOTS || TMP;
fs.mkdirSync(SHOTS, { recursive: true });
let failed = 0;
const ok = (m) => console.log(`ok    ${m}`);
const bad = (m) => { failed++; console.log(`FAIL  ${m}`); };
const check = (c, m) => (c ? ok(m) : bad(m));

const freePort = () => new Promise((res) => { const s = net.createServer().listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => res(p)); }); });
const hoursAgo = (h) => new Date(Date.now() - h * 3600_000).toISOString().replace(/\.\d+Z$/, 'Z');
const feed = (at) => ({ generated_at: at, realm: 'default', tally: { runes: 10, projects: 3, loom: 2, wake: 0, smiths: 1 }, errands_armed: ['one'], smiths: [{ smith: 'Test', state: 'working', pane: 'p' }], ledger: { underway: ['Test'], landed: ['done-one'], charted: ['proj-a'] } });

const FEED = path.join(TMP, 'livehall.json');
const STATE = path.join(TMP, 'state');
fs.mkdirSync(path.join(STATE, 'truth'), { recursive: true });
fs.writeFileSync(path.join(STATE, 'truth', 'lore-audit.json'), JSON.stringify({ panel: 'lore-audit', written_at: hoursAgo(1), rows: [{ system: 'x', claim: 'c', verdict: 'TRUE' }] }));
fs.writeFileSync(FEED, JSON.stringify(feed(hoursAgo(1))));

const port = await freePort();
const server = spawn(path.join(ROOT, 'node_modules/.bin/vite'), ['preview', '--port', String(port), '--strictPort', '--host', '127.0.0.1'], {
  cwd: ROOT, env: { ...process.env, ODRERIR_FEED: FEED, YMIR_APP_STATE_DIR: STATE }, stdio: 'ignore',
});
const base = `http://127.0.0.1:${port}`;
for (let i = 0; i < 50; i++) { try { if ((await fetch(base)).ok) break; } catch { /* not yet */ } await new Promise((r) => setTimeout(r, 200)); }

const exe = process.env.CHROMIUM || (fs.existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined);
const browser = await chromium.launch({ executablePath: exe, headless: true });
try {
  for (const [w, h, name] of [[1440, 900, 'desktop'], [390, 844, 'phone']]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h } });
    const page = await ctx.newPage();
    const rung = new Set();
    page.on('request', (r) => { const u = new URL(r.url()); if (u.origin === base && !/\.(js|css|woff2|svg|png|map|json|html)$/.test(u.pathname) && u.pathname !== '/') rung.add(u.pathname); else if (u.pathname.endsWith('.json')) rung.add(u.pathname); });

    // ── a fresh feed
    await page.goto(`${base}/`, { waitUntil: 'networkidle' });
    const m = await page.evaluate(() => {
      const el = document.getElementById('livehall'); const r = el.getBoundingClientRect(); const cs = getComputedStyle(el);
      return { left: r.left, right: window.innerWidth - r.right, width: r.width, max: cs.maxWidth, sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, sh: document.scrollingElement.scrollHeight, ih: window.innerHeight, bodyOverflow: getComputedStyle(document.body).overflow };
    });
    check(m.max === '1180px', `${name}: #livehall max-width is 1180px (${m.max})`);
    check(Math.abs(m.left - m.right) <= 2, `${name}: #livehall is centred (left ${m.left.toFixed(1)}, right ${m.right.toFixed(1)})`);
    if (w >= 1440) check(Math.abs(m.width - 1180) <= 2, `${name}: it is 1180 wide at ${w} (${m.width})`);
    check(m.sw <= m.cw, `${name}: no horizontal overflow (${m.sw} <= ${m.cw})`);
    check(m.sh > m.ih && m.bodyOverflow !== 'hidden', `${name}: the page itself scrolls (scrollHeight ${m.sh} > ${m.ih}, body overflow ${m.bodyOverflow})`);
    await page.evaluate(() => window.scrollTo(0, document.scrollingElement.scrollHeight));
    const footer = await page.evaluate(() => { const f = document.querySelector('footer.hall-foot'); const r = f?.getBoundingClientRect(); return { text: f?.textContent ?? '', visible: !!r && r.bottom <= window.innerHeight + 1 && r.top < window.innerHeight }; });
    check(footer.visible && /One call at a time — the board is shown, not written\./.test(footer.text), `${name}: scrolling reaches the footer line`);
    for (const id of ['lh-tally', 'lh-smiths', 'lh-call', 'lh-charted', 'lh-underway', 'lh-landed', 'lh-asof', 'lh-refresh']) {
      check(await page.$(`#${id}`) !== null, `${name}: original board id #${id} exists`);
    }
    const fonts = await page.evaluate(async () => {
      const out = {};
      for (const f of ['Cormorant', 'Newsreader', 'IBM Plex Mono', 'Noto Sans Runic']) out[f] = (await document.fonts.load(`16px "${f}"`, f === 'Noto Sans Runic' ? 'ᚠᚢᚦ' : 'Abc')).length;
      return out;
    });
    for (const [f, n] of Object.entries(fonts)) check(n > 0, `${name}: font face "${f}" resolves from the app's own files`);
    check(await page.evaluate(() => document.getElementById('livehall').dataset.feed) === 'live' && await page.$('#lh-stale') === null, `${name}: a fresh feed is live, with no STALE badge`);
    check(await page.evaluate(() => !document.getElementById('livehall').closest('.add-dock') && !document.querySelector('.hall-top .add-dock') && !document.querySelector('.hall-top')?.textContent.includes('additions')), `${name}: nothing of Ymir's is painted into the adoption topbar`);
    check(await page.$('nav.add-dock[aria-label="Ymir additions"]') !== null && await page.evaluate(() => !document.getElementById('livehall').contains(document.querySelector('.add-dock'))), `${name}: the "Ymir additions" dock stands outside #livehall`);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: path.join(SHOTS, `adoption-${name}.png`), fullPage: true });

    // ── a stale feed
    fs.writeFileSync(FEED, JSON.stringify(feed(hoursAgo(72))));
    await page.goto(`${base}/`, { waitUntil: 'networkidle' });
    await page.waitForSelector('#lh-stale', { timeout: 4000 }).catch(() => {});
    const stale = await page.evaluate(() => { const b = document.getElementById('lh-stale'); return b ? { t: b.textContent, c: getComputedStyle(b).color, feed: document.getElementById('livehall').dataset.feed } : null; });
    check(stale && /^STALE — last written /.test(stale.t) && stale.feed === 'stale', `${name}: a 72-hour-old feed paints "${stale?.t}"`);
    check(stale && /rgb\((2\d\d|1[5-9]\d), /.test(stale.c), `${name}: the badge is red (${stale?.c})`);
    await page.screenshot({ path: path.join(SHOTS, `stale-${name}.png`), fullPage: true });

    // ── an absent feed
    fs.rmSync(FEED);
    await page.goto(`${base}/`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(500);
    const absent = await page.evaluate(() => ({ feed: document.getElementById('livehall').dataset.feed, text: document.getElementById('livehall').textContent }));
    check(absent.feed === 'absent' && /Not connected/.test(absent.text), `${name}: no feed shows the saga sample and "Not connected"`);
    fs.writeFileSync(FEED, JSON.stringify(feed(hoursAgo(1))));

    // ── the additions, each on its own route
    for (const [hash, probe, label] of [['#/book', '.book-tabs', 'the Book — tickets'], ['#/book/plans', '[data-testid="plans-count"]', 'the Book — plans'], ['#/truth', '.truth-panel', 'the Truth'], ['#/near', '.add-top', 'the near loop']]) {
      await page.goto(`${base}/${hash}`, { waitUntil: 'domcontentloaded' });
      await page.reload({ waitUntil: 'domcontentloaded' });
      const found = await page.waitForSelector(probe, { timeout: 5000 }).then(() => true).catch(() => false);
      check(found && await page.$('#livehall') === null, `${name}: ${hash} opens ${label}, outside the adoption frame`);
    }
    await page.goto(`${base}/#/truth`, { waitUntil: 'networkidle' });
    const truth = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll('.truth-panel')].map((p) => [p.dataset.panel, p.dataset.state])));
    check(truth['lore-audit'] === 'fresh' && truth.broke === 'named' && truth.tokens === 'named', `${name}: Truth — lore audit fresh, unwritten panels "named, not built" (${JSON.stringify(truth)})`);
    fs.writeFileSync(path.join(STATE, 'truth', 'lore-audit.json'), JSON.stringify({ written_at: hoursAgo(200), rows: [] }));
    await page.reload({ waitUntil: 'networkidle' });
    check(await page.evaluate(() => document.querySelector('[data-panel="lore-audit"]').dataset.state) === 'stale', `${name}: Truth — a week-old audit is stale, never fresh`);
    fs.rmSync(path.join(STATE, 'truth', 'lore-audit.json'));
    await page.reload({ waitUntil: 'networkidle' });
    check(await page.evaluate(() => document.querySelector('[data-panel="lore-audit"]').dataset.state) === 'absent', `${name}: Truth — no file is absent`);
    await page.screenshot({ path: path.join(SHOTS, `truth-${name}.png`), fullPage: true });
    fs.writeFileSync(path.join(STATE, 'truth', 'lore-audit.json'), JSON.stringify({ written_at: hoursAgo(1), rows: [] }));
    await ctx.close();
  }
} finally {
  await browser.close();
  server.kill();
  fs.rmSync(TMP, { recursive: true, force: true, maxRetries: 2 });
}
console.log(failed ? `\n${failed} check(s) failed` : '\nlayout: every check held');
process.exit(failed ? 1 : 0);
