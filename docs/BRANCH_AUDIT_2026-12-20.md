# Trust5 branch audit — 20 December (arena vs main)

Scope: `aiagent1510/Trust5-AI` — arena branch `arena/7c0ab763-trust5-ai`
(protected integration target) vs `main`. File-level classification per the
December engineering audit. No branches were switched, merged or rewritten.

## Summary

| Class | What | Decision |
| --- | --- | --- |
| Retained (arena-only) | The entire live `src/` tree: agent loop, MCP, voice, routines, persistent tasks, memory, updater, provider catalog, PC/network scans, side panel, options | Keep — this IS the product; main has none of it |
| Superseded (main-only) | `extensions/chrome/` — old webpack/babel extension (manifest 683 bytes) | Reject — would reintroduce a duplicate agent runtime and a second build system |
| Ported (main-only) | `tools/trust5-companion/` scripts: `install-startup.ps1` (sha 0ccaa7a5), `upgrade-companion.ps1` (sha 6c9b52ba), `Dpapi-Config.ps1` (sha 6434fb4e) | Adopted — now in `companion/` in the arena build (v1.5.7) |
| Neutral | `docs/`, `public/`, `.github/` | Arena CI supersedes main's; no action |

## Ported on 20 December

- **install-startup.ps1** — first-time install: extension-ID validation,
  256-bit pairing-token generation, model endpoint + approved workspace
  roots, logon Scheduled Task with restart-on-failure.
- **upgrade-companion.ps1** — atomic upgrade: stop → swap task action →
  health-poll `/v1/health` → rollback on failure. Companion self-update
  foundation.
- **Dpapi-Config.ps1** — Windows DPAPI protect/unprotect for secrets at rest.

Same project, same licence — no third-party obligations introduced.

## New extension-side bridge (built on the ported contract)

The arena extension had no code speaking the Companion contract (loopback
port 43127, `Authorization: Bearer <token>`, `GET /v1/health`). Added in
v1.5.7: `src/common/companion.js` (pure, unit-tested), `probeCompanion` in
`src/background/storage.js`, `COMPANION_SAVE/LOAD/TEST` message handlers in
the service worker (token never echoed back), and a Settings → Windows
Companion panel with Test connection.

Tests: `tests/companion.test.js` (4) — suite total 239/239.

## Verification statement

- Linux sandbox: 239/239 tests pass after the port and bridge work.
- The three PowerShell scripts are untested here (no Windows host) — flagged
  as requiring the user's Windows machine.
