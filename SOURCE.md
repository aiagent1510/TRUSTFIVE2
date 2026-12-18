# Source status

**Current release: Trust5 v0.9.9** — see `docs/BUILD-REPORT-v0.9.9.md`.

This branch carries the release meta-files (manifest, README, checksums, build
report) plus the NEW v0.9.9 platform source: the standalone agent CLIs
(`agent/trust5-engineer.mjs` — the backend AI engineer; `agent/trust5-scan.mjs`
— disk + archive + network scanner) and the new pure modules
(`src/common/full-backup.js`, `src/common/free-api-directory.js`,
`src/common/scout.js`) with their tests. The complete tree (92 files) is
published as the release archive `Trust5-v0.9.9.zip` and verified by
`checksums.txt` (sha256, every file).

## To mirror the full source here (2 minutes, from a machine with the zip)

```bash
unzip Trust5-v0.9.9.zip -d trust5
cd trust5
git init && git remote add origin https://github.com/aiagent1510/TRUSTFIVE2.git
git checkout -b full-source
git add -A && git commit -m "Trust5 v0.9.9 full source"
git push -u origin full-source
```

Merge into main when ready. The zip contains README, LICENSE, manifest,
package.json, icons/, src/ (background, common, content, options, sidepanel,
vendored libs), agent/ (engineer + scanner) and tests/ (131 passing:
`node --test tests/*.test.js`).

## v0.9.9 in one paragraph

The platform build: **Trust5 Engineer** (model-independent backend coding
agent with a test gate, isolated branches and auto-rollback), **network
discovery** (`node trust5-scan.mjs --net` finds every machine on your LAN and
saves it), **daily automatic backup** of the entire setup to
Downloads/Trust5 Backups (the settings-loss bug is dead), and the **Free API
Directory** — 50+ services that want you to use their API free, browsable and
searched by Scout alongside the 104-provider catalog with a Top-10 chip and
"guide me" signup walkthroughs.
