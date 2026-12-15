# start.sh: never hand back to the ymir-app that launched it (2026-12-03)

**What broke.** `start.sh` ended with `exec ymir-app odrerir` once the hall answered, and Ymir's `ymir-app`
launched an installed app with `exec <home>/current/start.sh`. Each exec'd the other forever, in the same pid:
about 160 bash and curl processes a second for every click on the icon, until the machine slowed to a crawl.

**The fix.** `start.sh` opens the window itself (Ymir's desktop shell, `scripts/electron.sh start --view odrerir`,
or a browser without it) when `ymir-app` launched it (`YMIR_APP_LAUNCHING=odrerir`, set by ymir-app from the same
date) or when it has already handed to `ymir-app` once (`ODRERIR_HANDED=1`, so an older ymir-app with no mark
still ends after one round). A plain `./start.sh` from a terminal still hands to `ymir-app` as before.

**The proof.** `tests/test-start-ends.sh` (in CI): a fake hall that already answers and a fake old ymir-app; the
launch ends within a second and opens the window once. On the old `start.sh` the same test counts about 100
hand-backs in its one second and times out.
