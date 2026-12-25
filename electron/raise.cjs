// raise.cjs — how the desktop shell raises a stopped hall (plan 449 Step 4). No Electron in here: main.cjs hands in the
// two things it owns (a reachability probe and `spawn`), so tests/test-ensure-hall.sh can drive it with fakes.
//
// Before: `ROOT` was the release's `../../..` — the app HOME after the 2026-11-19 split — and the raise tried
// `ROOT/scripts/start.sh`, which does not exist there. Launched while the server was down, the shell waited 40 s and
// opened a dead URL. Now it resolves the script the way the launcher does:
//   1. the app's OWN `start.sh` (this release's root), asked not to open a window (ODRERIR_NO_WINDOW=1 — the shell
//      is the window, and the script's window hand-off would raise a second one);
//   2. else Ymir's `${YMIR_RUNTIME_DIR}/scripts/start.sh`, which raises every surface the stack carries;
//   3. else nothing: it says so and does not spawn a path that is not there.
const fs = require('node:fs');
const path = require('node:path');

function raiseScripts({ appRoot, runtimeDir, exists = fs.existsSync }) {
  const out = [];
  const own = path.join(appRoot, 'start.sh');
  if (exists(own)) out.push({ script: own, cwd: appRoot, env: { ODRERIR_NO_WINDOW: '1' } });
  if (runtimeDir) {
    const pin = path.join(runtimeDir, 'scripts', 'start.sh');
    if (exists(pin)) out.push({ script: pin, cwd: runtimeDir, env: {} });
  }
  return out;
}

/** Resolves true once the hall answers; raises it ONCE when it does not; false when it never comes up. */
async function ensureHall({ url, reachable, spawn, appRoot, runtimeDir, exists, wait = (ms) => new Promise((r) => setTimeout(r, ms)), tries = 40, log = console.warn }) {
  if (await reachable(url)) return true;
  const [first] = raiseScripts({ appRoot, runtimeDir, exists });
  if (!first) {
    log('[ymir] the hall is down and no start script was found (looked for ' + path.join(appRoot, 'start.sh') + (runtimeDir ? ' and ' + path.join(runtimeDir, 'scripts', 'start.sh') : '') + ')');
    return false;
  }
  const child = spawn('bash', [first.script], { cwd: first.cwd, env: { ...process.env, ...first.env }, detached: true, stdio: 'ignore' });
  if (child && child.unref) child.unref();
  for (let i = 0; i < tries; i += 1) {
    await wait(1000);
    if (await reachable(url)) return true;
  }
  return false;
}

module.exports = { raiseScripts, ensureHall };
