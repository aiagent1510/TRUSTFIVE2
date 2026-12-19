# Trust5 browser extension

Trust5 is a bring-your-own-LLM browser agent: it reads and acts on web pages
using any model you choose, and your keys stay in your browser.

Built on the open-source OpenSidekick project (MIT), rebranded for Trust5
with the Trust5 logo and colour scheme. Upstream source and releases:
https://github.com/esterhuizen/opensidekick — Brand: https://trustfive.co.uk

## v0.9.9 — the platform build: Engineer, network scan, auto-backup, the directory

- **Trust5 Engineer** (`agent/trust5-engineer.mjs`) — the backend AI agent
  that builds Trust5 itself. Model-independent (Ollama/LM Studio/any free
  OpenAI-compatible gateway), plan→act→test loop, file tools locked inside
  the repo, allowlisted commands, isolated `engineer/*` branches, and a hard
  **test gate**: `node --test` must pass or `--auto-rollback` reverts
  everything. A working install is never overwritten with an untested
  build.
- **Network discovery** (`node trust5-scan.mjs --net`) — sweeps every
  subnet you're attached to, probes 19 ports that matter (Ollama, LM
  Studio, SSH, SMB, RDP, MySQL, web…), sniffs banners, writes
  `trust5-hosts.json`. Import in the vault: every machine saved for good,
  riding the full backup.
- **Daily automatic backup** — the service worker writes the entire world
  (providers, keys, settings, prompts, workflows, hosts, Scout hunts) to
  Downloads/Trust5 Backups daily with zero user action; a fresh empty
  install greets you with a restore banner. The "I upgraded and lost
  everything" bug is dead.
- **The Free API Directory** — 50+ services that WANT you to use their API
  free (keyless endpoints, free keys, free tiers), browsable under Scout's
  card, searched by Scout with the 104-provider catalog, plus a **Top 10
  free** chip and **guide me** signup walkthroughs on the Free Key Center.
- **131/131 tests passing**.

Earlier releases (v0.9.8 Scout the unrestricted free-API hunter; v0.9.7
live quota meter; v0.9.6 archive-sweeping scanner + one-click harvest;
v0.9.5 batch test/keep/purge + one-file move-everything; v0.9.4 Free Key
Center + free-pool auto-fallback; v0.9.3 API Key Vault + 100-provider
catalog; v0.9.0–0.9.2 feature parity: memory, sub-agents, badges, voice,
downloads, IDF recall, shadow-DOM/iframe piercing, nav rail + model
picker) — see `docs/BUILD-REPORT-v0.9.9.md` and the zip's README for the
full history.

See `SOURCE.md` for how the complete tree is published, and
`checksums.txt` (sha256 per file) to verify any release zip.

Licensed under the MIT License (see LICENSE, which retains the upstream
OpenSidekick contributors notice as required by the license).
