import { defineConfig, type Connect, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Óðrerir — the Live Hall, built like the high seat. Ports are env-driven with
// the historic defaults (Rule 07): the window and every door know :4322.
const HALL_PORT = Number(process.env.ODRERIR_PORT ?? 4322);
const HALL_HOST = process.env.ODRERIR_HOST ?? '127.0.0.1';
// The raise buttons open the other halls through the Hlidskjalf gate — but the
// gate is on :3889, a foreign origin to this SPA. The SAME-ORIGIN road is the
// vite proxy (the high seat uses it too): /api rides to the gate, and the
// local desktop seat is trusted. (2026-09-24 — a direct cross-origin POST is
// CORS-blocked and the buttons die silently.)
const GATE_ORIGIN = process.env.ODRERIR_GATE ?? 'http://127.0.0.1:3889';
const apiProxy = { '/api': GATE_ORIGIN };

const HERE = path.dirname(fileURLToPath(import.meta.url));

// THE HALL'S LIVE FEED, AT REQUEST TIME (plan 51 P9c doctrine: resolve at the
// request, never restate at build). The board reads `/livehall.json`;
// `systems/snotra/services/cron/hall-snapshot.sh` writes `public/livehall.json` from the real system
// state (runes · projects · cron · wake · smiths), and ALSO `dist/livehall.json`
// whenever a dist/ exists. This plugin serves the public/ snapshot from disk on
// EVERY request, so in the CLONE shape (vite dev, or vite preview with this
// config) the feed is whatever the snapshot job last wrote. A packaged seat
// carries no vite.config.ts (the tarball ships dist/ · electron/ · README.md),
// so this plugin never runs there — and `vite preview` serves the dist/ file
// statically, which the snapshot job rewrites in place. Either way the served
// feed is the job's last write, not a build-time bake. No file → 404 → the
// board honestly keeps the saga's tale rather than inventing rows.
function livehallFeed(): Plugin {
  // ODRERIR_FEED names another file (the browser-layout test serves fixtures through it); by default the release's own link.
  const snapshot = process.env.ODRERIR_FEED ? path.resolve(process.env.ODRERIR_FEED) : path.resolve(HERE, 'public/livehall.json');
  const serve: Connect.NextHandleFunction = (req, res, next) => {
    if ((req.url ?? '').split('?')[0] !== '/livehall.json') return next();
    try {
      const body = fs.readFileSync(snapshot);
      res.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
      res.end(body);
    } catch {
      res.writeHead(404, { 'content-type': 'application/json; charset=utf-8' });
      res.end('{}');
    }
  };
  return {
    name: 'ymir-livehall-feed',
    configureServer(server) {
      server.middlewares.use(serve);
    },
    configurePreviewServer(server) {
      server.middlewares.use(serve);
    },
  };
}

// THE TRUTH WING'S DOOR (plan 449 Step 5): `/truth/<panel>.json` is read at request time from the app's state dir
// (`<state>/truth/`), where Ymir's hall-snapshot job copies each owner job's dated output — the lore audit's own file,
// wrapped with that file's own mtime. Only a plain `<name>.json` is served (no path climbing), loopback only, read only;
// no file → 404 → the panel says "absent". The hall never measures: it serves what the owner wrote.
function truthFeed(): Plugin {
  const dir = path.join(
    process.env.YMIR_APP_STATE_DIR ?? path.join(process.env.XDG_STATE_HOME ?? path.join(process.env.HOME ?? '', '.local/state'), 'odrerir'),
    'truth',
  );
  const serve: Connect.NextHandleFunction = (req, res, next) => {
    const m = /^\/truth\/([a-z][a-z0-9-]*)\.json$/.exec((req.url ?? '').split('?')[0]);
    if (!m) return next();
    try {
      const body = fs.readFileSync(path.join(dir, `${m[1]}.json`));
      res.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
      res.end(body);
    } catch {
      res.writeHead(404, { 'content-type': 'application/json; charset=utf-8' });
      res.end('{}');
    }
  };
  return {
    name: 'ymir-truth-feed',
    configureServer(server) {
      server.middlewares.use(serve);
    },
    configurePreviewServer(server) {
      server.middlewares.use(serve);
    },
  };
}

export default defineConfig({
  plugins: [react(), livehallFeed(), truthFeed()],
  base: './',
  server: {
    host: HALL_HOST,
    port: HALL_PORT,
    strictPort: false,
    proxy: apiProxy,
    fs: {
      // The cloth is the app's own copy now (src/house-design, the split 2026-11-19): nothing outside the app is
      // served, which is also fault 1's guard — an allow-list that climbs is how the panels once got HTML for JSON.
      allow: ['.'],
    },
  },
  preview: {
    host: HALL_HOST,
    port: HALL_PORT,
    proxy: apiProxy,
  },
  build: {
    outDir: 'dist',
    sourcemap: true,
  },
});