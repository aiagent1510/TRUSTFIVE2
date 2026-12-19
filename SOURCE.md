# Source status

**Current release: Trust5 v1.0.0** — see `docs/BUILD-REPORT-v1.0.0.md` in the
release zip, and the v1.0.0 section of `README.md`.

This branch carries the release meta-files (manifest, README, checksums,
update-feed) plus the new v1.0.0 platform source:

- `src/common/voice.js` — the Jarvis voice engine (Chrome's built-in speech
  synthesiser: no key, no signup, nothing leaves the browser). Markdown
  stripping, sentence-boundary chunking, voice/rate/pitch/volume settings,
  and dictation (speech → text) for the mic buttons.
- `src/common/updater.js` — the Update Manager's brain. Two feeds (GitHub
  releases first, then this repo's `update-feed.json` on main), stable/beta
  channels, dotted-numeric + prerelease version comparison, SHA-256
  verification via WebCrypto, verified download, and update history.
- `src/common/provider-catalog.js` — 116 providers (was 104): Ollama Cloud,
  Abacus.AI RouteLLM, Gcore, CometAPI, Nscale, and the ten voice providers
  (ElevenLabs, Cartesia, Deepgram Aura, Azure/Google/Amazon speech, PlayAI,
  local Piper + Kokoro). Plus `searchCatalogRanked` — the ranked live
  type-ahead ("z.ai" → Z.ai first, "free" → the free tier, subsequence
  fallback for typos) that replaced the old add-provider dropdown.
- `tests/{voice,updater,provider-search}.test.js` — the new tests (29).

The complete runnable tree (108 files — options UI wiring, service-worker
update alarm, side-panel voice upgrade, vendored libs, icons) ships in the
release archive `Trust5-v1.0.0.zip` and is verified by `checksums.txt`.
Local: `node --test tests/*.test.js` → **166/166 passing**.

## Make the Update Manager live for every install (2 minutes)

The extension checks GitHub releases FIRST, then `update-feed.json` on main.
To publish:

1. On github.com → Releases → **Draft a new release** → tag `v1.0.0` on the
   `v1.0.0` branch → title `Trust5 v1.0.0` → attach **Trust5-v1.0.0.zip**
   → Publish.
2. Done. Every Trust5 install with a build older than 1.0.0 now sees the
   update card (Settings → Updates), downloads the zip, verifies its
   SHA-256 automatically (GitHub publishes the asset digest), and walks
   the same-folder install. `update-feed.json` on main is the fallback and
   already points at the same asset.

## To mirror the full source here (2 minutes, from a machine with the zip)

```bash
unzip Trust5-v1.0.0.zip -d trust5
cd trust5
git init && git remote add origin https://github.com/aiagent1510/TRUSTFIVE2.git
git checkout -b full-source-v100
git add -A && git commit -m "Trust5 v1.0.0 full source"
git push -u origin full-source-v100
```

## v1.0.0 in one paragraph

Trust5 talks, updates itself, and searches the whole planet of providers as
you type: **the Jarvis voice** (built into Chrome — free, keyless; Scout
answers and agent replies read aloud; a mic button speaks your questions),
**the Update Manager** (daily release-feed checks, backup-first,
SHA-256-verified one-click updates that never lose a setting — same folder
= same extension ID), and **the live provider picker** (ranked type-ahead
over all 116 providers). 166/166 tests passing.
