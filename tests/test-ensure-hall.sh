#!/usr/bin/env bash
# test-ensure-hall.sh — a stopped hall is raised by the desktop shell, once, from a script that exists (plan 449 Step 4).
#
# Before, the shell tried `<app home>/scripts/start.sh` (never there after the split), waited 40 s and opened a dead URL.
# This drives electron/raise.cjs (no Electron needed) with a fake release root holding a fake start.sh that logs its call
# and a probe that answers only after it ran:
#   · the hall is down, the release has start.sh        → it is run once, with ODRERIR_NO_WINDOW=1, and the shell goes on
#   · the hall is already up                            → nothing is run
#   · no own start.sh, Ymir's runtime has one           → that one is run
#   · neither exists                                    → nothing is spawned, false, and the missing paths are named
#   · main.cjs never names `scripts/start.sh` under the app home, and opens the window after ensureHall
# Exit: 0 every case held · 1 a case failed.
set -u
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
TMP="$(mktemp -d "${TMPDIR:-/tmp}/odrerir-ensure.XXXXXX")"
trap 'rm -rf "$TMP"' EXIT
fail=0
ok()  { printf 'ok    %s\n' "$1"; }
bad() { printf 'FAIL  %s\n' "$1"; fail=1; }

mkdir -p "$TMP/rel" "$TMP/pin/scripts" "$TMP/bare"
printf '#!/usr/bin/env bash\necho "own start.sh no_window=${ODRERIR_NO_WINDOW:-} args=$*" >>"%s/log"\ntouch "%s/up"\n' "$TMP" "$TMP" >"$TMP/rel/start.sh"
printf '#!/usr/bin/env bash\necho "pin start.sh" >>"%s/log"\ntouch "%s/up"\n' "$TMP" "$TMP" >"$TMP/pin/scripts/start.sh"
chmod +x "$TMP/rel/start.sh" "$TMP/pin/scripts/start.sh"

drive() {  # <appRoot> <runtimeDir> <startUp 0|1>  → prints the result of ensureHall
  rm -f "$TMP/up" "$TMP/log"; [ "$3" = 1 ] && touch "$TMP/up"
  node -e '
    const { ensureHall } = require(process.argv[1] + "/electron/raise.cjs");
    const fs = require("node:fs"), cp = require("node:child_process");
    const spawns = [];
    ensureHall({
      url: "http://127.0.0.1:1/", appRoot: process.argv[2], runtimeDir: process.argv[3],
      reachable: async () => fs.existsSync(process.argv[4] + "/up"),
      spawn: (cmd, args, opts) => { spawns.push(args[0]); return cp.spawn(cmd, args, { ...opts, detached: false, stdio: "ignore" }); },
      wait: (ms) => new Promise((r) => setTimeout(r, 120)), tries: 25, log: (m) => console.error(m),
    }).then((r) => { console.log(JSON.stringify({ result: r, spawns })); });
  ' "$ROOT" "$1" "$2" "$TMP"
}

out="$(drive "$TMP/rel" "" 0)"; sleep 0.3
[ "$out" = "{\"result\":true,\"spawns\":[\"$TMP/rel/start.sh\"]}" ] && ok "down + own start.sh: raised once, shell goes on" || bad "down + own start.sh: $out"
grep -q 'no_window=1' "$TMP/log" && ok "the raise asks for no second window (ODRERIR_NO_WINDOW=1)" || bad "no_window flag missing: $(cat "$TMP/log" 2>&1)"
out="$(drive "$TMP/rel" "" 1)"
[ "$out" = '{"result":true,"spawns":[]}' ] && ok "already up: nothing is run" || bad "already up: $out"
out="$(drive "$TMP/bare" "$TMP/pin" 0)"; sleep 0.3
[ "$out" = "{\"result\":true,\"spawns\":[\"$TMP/pin/scripts/start.sh\"]}" ] && ok "no own start.sh: Ymir's runtime script is the fallback" || bad "runtime fallback: $out"
out="$(drive "$TMP/bare" "" 0 2>"$TMP/err")"
[ "$out" = '{"result":false,"spawns":[]}' ] && grep -q 'no start script was found' "$TMP/err" && ok "neither exists: nothing spawned, the missing paths are named" || bad "neither: $out / $(cat "$TMP/err")"

grep -q "'scripts', 'start.sh'" "$ROOT/electron/main.cjs" && bad "main.cjs still names scripts/start.sh itself" || ok "main.cjs does not build an app-home scripts/start.sh path"
awk '/await ensureHall\(\)/{e=NR} /openWindow\(HALL, APP_NAME\)/{if(e && NR>e){f=1}} END{exit !f}' "$ROOT/electron/main.cjs" && ok "the window opens after ensureHall" || bad "openWindow does not follow ensureHall"
exit "$fail"
