# Trust5 — Agent Feature Parity Inventory

Last verified: 2026-12-20 against repo at v1.5.6 (231 tests green).
Purpose: single source of truth for the autonomous engineering agent. Update after every completed increment. Verify claims against code before trusting this file.

## Legend

- [x] implemented & verified
- [~] partially implemented (notes say what's missing)
- [ ] not started

## What Trust5 already does (do NOT rebuild)

| Area | Status | Evidence / notes |
| --- | --- | --- |
| Encrypted local vault for API keys | [x] | `trust5.vault.v1` in chrome.storage; `mergeSeedVault` preserves data across upgrades |
| Whole-PC API-key scanner | [x] | File System Access API, `src/options/options.js` scanFolder(wholePC), patterns in `src/common/keyscan.js`; detects AWS/Azure/GCP/Slack/GitHub/GitLab/Anthropic/OpenRouter/HF/DO/generic sk-; abortable, progress UI |
| Auto-update pipeline | [x] | update-feed.json (GitHub main) → static site zips → SHA-256 + sizeBytes verify → banner → `chrome.runtime.reload()`; vault/hosts preserved; E2E verified 1.5.2→1.5.3, 1.5.3→1.5.4, 1.5.4→1.5.5, 1.5.5→1.5.6 |
| Scheduled update checks | [x] | `chrome.alarms` |
| Memory engine | [x] | `src/common/memory.js`: save/dedupe/cap (200), IDF-weighted search, forget by id/query, prompt injection; `trust5.memory.v1` |
| Memory user controls | [x] | v1.5.4 Options Memory panel: view, IDF search filter, inline edit, delete one, manual add, Export JSON, Forget-everything with confirm |
| Long-term memory agent tools | [x] | memory_save / memory_search / memory_forget in `src/background/tools.js` |
| Persistent, resumable tasks | [x] | v1.5.5 `trust5.tasks.v1` + `src/common/tasks.js` + Tasks & progress side-panel popover; survives worker/extension restart, resumable |
| Routines (log/retry/missed-run) | [x] | v1.5.6 `src/common/routines.js` + Settings run log; retry 5/15/60 backoff; catch-up policy |
| Store publishing (Path 1) | [x] | CWS API v2 script `scripts/cws-publish-v2.mjs`; item kephadopoalnodjmibogekilhfcoahbg; publisher 4f3a84c9-b646-4621-abd4-0eac4ed6798c; secrets outside repo |
| Store publishing (Path 2) | [~] | workflow YAML prepared (v2 endpoints) — needs commit to GitHub + 5 repo secrets; NOTE: repo holds only feed/manifest/docs, not full source, so the workflow's build-from-repo step needs a source mirror or an artifact input |
| Hosts management | [x] | `trust5.hosts.v1` |
| Onboarding seed prompt | [x] | dismissible, `trust5.seedDismissed.v1` |

## Competitor gaps — priority order

### 1. Memory & personalization controls — [x] (v1.5.4, 2026-12-20)
- Implemented: Memory panel in Options (`sec-memory`) — view all entries (newest first, IDF search filter), inline edit, delete one, add manually, Export JSON (`exportMemories`), Forget-everything with confirm. Writes `trust5.memory.v1` via the same store the agent's memory_save/search/forget tools use, so controls take effect instantly.
- Tests: tests/memory.test.js — export shape/sort/fields + empty/ragged input.
- Remaining: per-tag filters; "forget matching this search" button (agent-side memory_forget already supports it).

### 2. Persistent, resumable tasks — [x] (v1.5.5, 2026-12-20)
- Implemented: durable task store `trust5.tasks.v1` (pure logic in `src/common/tasks.js`, storage in `src/background/storage.js`). Every chat run creates a record with goal, plan (from plan-approval), current step, and checkpoints (the model's own progress notes + blocked steps). A worker/extension restart marks running tasks `interrupted` (`markInterrupted`, runs at every worker start); the side panel's new "Tasks & progress" popover shows status chips, progress bars, current step, and Resume / Stop / Remove buttons. Resume starts a fresh chat seeded with `resumePrompt` (goal + done/failed/pending steps + last notes) and reuses the same record.
- Wire-up: `runAgent` takes an optional `tracker` (plan/stepStart/stepEnd/note/done hooks); the service worker persists throttled (1.5s trailing), closes the record done/failed/cancelled/interrupted in the run's finally, and answers LIST_TASKS / TASK_GET / TASK_ACTION / TASK_RESUME messages broadcasting TASKS_CHANGED.
- Tests: tests/tasks.test.js — 9 regressions (lifecycle, close-idempotency, plan cap, checkpoint cap, recovery, resume prompt, tolerant reader, store cap/upsert, UI projection).
- Remaining: cross-chat task list is per-device only (no sync); resume always starts a new chat.

### 3. Routines (scheduled/event runs) — [x] (v1.5.6, 2026-12-20)
- Implemented on top of the existing chrome.alarms scheduled tasks (renamed "routines" in copy where shown). Per-routine run log: last 20 runs (`recordRunLog`, `src/common/routines.js`) with status ok/failed/skipped, summary, duration, trigger (alarm/retry/manual/missed), and whether the change-only check kept it quiet; shown in Settings as a collapsible log under each routine with a "Last run …" roll-up line.
- Retry: failed runs retry automatically up to 3 times with 5/15/60-minute backoff (one-shot `osk:schedretry:<id>` alarms; per-routine "Retry failed runs" switch, default on; success clears the pending retry).
- Pause/resume: the existing per-routine Enabled switch unregisters/re-registers the period alarm — paused blocks firing.
- Missed-run policy: per-routine choice — "Skip" (default; next period fires as usual) or "Catch up" (worker-start `checkMissedRuns` runs once when overdue by interval + 10 min grace, logged with trigger "missed"). Chrome doesn't fire alarms while closed, so the check also fires any retry whose backoff elapsed while shut.
- Tests: tests/routines.test.js — 5 regressions (log cap/clean, roll-up, backoff chain + due check, missed-run policy matrix, tolerant reader); suite 231 green.
- Remaining: event-triggered routines (on page visit / on update) not started; no per-run diff view.

### 4. Unified activity & approval history — [ ]
- Missing: durable log of proposals, decisions, actions, failures, rollbacks in one UI.
- Acceptance: every consequential action (consent required) appears with timestamp, target, outcome; user can filter and clear.

### 5. Named specialist agents — [ ]
### 6. Task teaching (workflow → editable skill) — [ ]
- Hard constraint: never capture passwords, payment data, one-time codes, CAPTCHAs.
### 7. Connectors & tools with least privilege — [ ]
### 8. Onboarding / a11y / error states polish — [~]
- Have: basic onboarding seed; missing systematic empty/error/permission/offline states.

## Known external blockers / pending

- CWS review of v1.5.1 in progress (submitted 2026-12-19/20); on approval, push v1.5.6 via Path 1: `node scripts/cws-publish-v2.mjs download/Trust5-v1.5.6.zip`.
- GitHub repo lacks full source mirror — Path 2 workflow build step and agent-brief repo assumptions depend on adding it (feed/manifest/docs commits work via the API).
- Windows Companion auto-update: not started; template = extension update pipeline.

## Rules for updating this file

- Move nothing to [x] without verifying the user-facing flow, not just code presence.
- Cite public competitor sources when adding parity claims.
- Record exact test counts after each increment.
