#!/usr/bin/env bash
# test-start-ends.sh — start.sh never hands back to the ymir-app that launched it (2026-12-03).
#
# start.sh used to `exec ymir-app odrerir` once the hall answered, and ymir-app ran start.sh again: an endless
# exec chain per click. Fenced under one temp dir: a fake hall that already answers (curl stub), a fake
# ymir-app that runs start.sh again (the old door, with no mark), and a fake desktop shell.
#
#   · launched by an old ymir-app that sets no mark: ends within a second, the window opens once
#   · launched by a new ymir-app (YMIR_APP_LAUNCHING=odrerir): opens the window itself, never calls ymir-app
#   · without Ymir's shell: falls back to xdg-open and ends
#
# Exit: 0 every case held · 1 a case failed.
set -u
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
TMP="$(mktemp -d "${TMPDIR:-/tmp}/odrerir-start.XXXXXX")"
trap 'rm -rf "$TMP"' EXIT

app="$TMP/app"; bin="$TMP/bin"; stubs="$TMP/stubs"; pin="$TMP/pin"; log="$TMP/log"
mkdir -p "$app/dist" "$bin" "$stubs" "$pin/scripts"
cp "$ROOT/start.sh" "$app/start.sh"; chmod +x "$app/start.sh"
: >"$app/dist/index.html"
printf '#!/bin/sh\nexit 0\n' >"$stubs/curl"                                   # the hall already answers
printf '#!/bin/sh\necho "xdg-open $*" >>"%s"\n' "$log" >"$stubs/xdg-open"
printf '#!/usr/bin/env bash\necho ymir-app >>"%s"\nexec "%s/start.sh" "$@"\n' "$log" "$app" >"$bin/ymir-app"  # the old door
printf '#!/usr/bin/env bash\necho "window $*" >>"%s"\n' "$log" >"$pin/scripts/electron.sh"
chmod +x "$stubs/curl" "$stubs/xdg-open" "$bin/ymir-app"

fail=0
ok()  { printf 'ok    %s\n' "$1"; }
bad() { printf 'FAIL  %s\n' "$1"; fail=1; }
run() {  # [env…] — the launch must end within a second; prints the exit code
  : >"$log"
  env -u YMIR_APP_LAUNCHING -u ODRERIR_HANDED PATH="$stubs:$PATH" XDG_STATE_HOME="$TMP/state" \
    YMIR_SHORTCUT_BIN="$bin" "$@" timeout 1 "$app/start.sh" >/dev/null 2>&1
  printf '%s' "$?"
}
count() { grep -c "^$1" "$log"; }

rc="$(run YMIR_RUNTIME_DIR="$pin")"
[ "$rc" = 0 ] && ok "an old ymir-app's launch ends within a second" || bad "exit $rc (124 = still looping)"
[ "$(count ymir-app)" = 1 ] && [ "$(count window)" = 1 ] && ok "ymir-app once, the window once" \
  || bad "ymir-app $(count ymir-app)x, window $(count window)x"

rc="$(run YMIR_RUNTIME_DIR="$pin" YMIR_APP_LAUNCHING=odrerir)"
[ "$rc" = 0 ] && [ "$(count ymir-app)" = 0 ] && grep -q '^window start --view odrerir' "$log" \
  && ok "launched by ymir-app: the window opens here, no hand-back" || bad "exit $rc, log: $(head -c 160 "$log" | tr '\n' ' ')"

rc="$(run YMIR_RUNTIME_DIR="" YMIR_APP_LAUNCHING=odrerir)"
[ "$rc" = 0 ] && grep -q '^xdg-open http://127.0.0.1:' "$log" \
  && ok "no desktop shell: a browser opens the hall" || bad "exit $rc, log: $(head -c 160 "$log" | tr '\n' ' ')"

exit "$fail"
