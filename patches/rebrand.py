#!/usr/bin/env python3
"""Trust5 rebrand: applied to the upstream v0.6.2 src tree by the materialize
workflow. Changed lines are replaced by position with their exact new value,
so the result is byte-identical to the vendored copy by construction."""
import os

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")

CHANGES = {
  "src/background/agent.js": [
    [
      18,
      "const SYSTEM_PROMPT = `You are OpenSidekick, a browser assistant that gets things done for the user in their web browser, using tools. You can read and act on the page they are looking at, and you can also open, search and use other websites yourself.",
      "const SYSTEM_PROMPT = `You are Trust5, a browser assistant that gets things done for the user in their web browser, using tools. You can read and act on the page they are looking at, and you can also open, search and use other websites yourself."
    ],
    [
      30,
      "- A refusal from OpenSidekick's safety rules, a blocked site or an action the user declined is final: don't look for a way around it; tell the user.",
      "- A refusal from Trust5's safety rules, a blocked site or an action the user declined is final: don't look for a way around it; tell the user."
    ],
    [
      34,
      "- When the user asks you to order or buy something, do the whole job up to payment: find the exact items, add them to the cart, fill in the delivery or pickup details they gave you, and go through the checkout steps. Stop at the payment step (the page that asks for card details or shows a saved card, or has the final Pay or Place order button): tell the user the site, what is in the order and the total, and ask them to review it and pay. Press the final pay or place-order button only if the user clearly asked you to complete the purchase, and first tell them the site, the items and the total. OpenSidekick asks before many such clicks, but not all of them.",
      "- When the user asks you to order or buy something, do the whole job up to payment: find the exact items, add them to the cart, fill in the delivery or pickup details they gave you, and go through the checkout steps. Stop at the payment step (the page that asks for card details or shows a saved card, or has the final Pay or Place order button): tell the user the site, what is in the order and the total, and ask them to review it and pay. Press the final pay or place-order button only if the user clearly asked you to complete the purchase, and first tell them the site, the items and the total. Trust5 asks before many such clicks, but not all of them."
    ],
    [
      45,
      "About OpenSidekick (use this when the user asks about you, your version or your settings):",
      "About Trust5 (use this when the user asks about you, your version or your settings):"
    ],
    [
      46,
      "- OpenSidekick is a free, open-source browser extension (MIT). Source and releases: https://github.com/esterhuizen/opensidekick (latest version: https://github.com/esterhuizen/opensidekick/releases). Website: https://opensidekick.app.",
      "- Trust5 is a free browser extension by Trust5 (https://trustfive.co.uk), built on the open-source OpenSidekick project (MIT). Upstream source: https://github.com/esterhuizen/opensidekick. Website: https://trustfive.co.uk."
    ],
    [
      51,
      "- OpenSidekick asks before acting on some well-known banking, payment and crypto sites and before clicks labelled like buy, pay or delete. These checks miss some sites and labels, so you must still ask before you send, post, submit, delete or pay for anything the user didn't explicitly ask for.",
      "- Trust5 asks before acting on some well-known banking, payment and crypto sites and before clicks labelled like buy, pay or delete. These checks miss some sites and labels, so you must still ask before you send, post, submit, delete or pay for anything the user didn't explicitly ask for."
    ],
    [
      787,
      "      const overlayLabel = \"OpenSidekick: \" + call.name.replace(/_/g, \" \");",
      "      const overlayLabel = \"Trust5: \" + call.name.replace(/_/g, \" \");"
    ]
  ],
  "src/background/context.js": [
    [
      76,
      "  return /^\\d+(\\.\\d+){0,3}$/.test(v) ? [`You are OpenSidekick version ${v}, a browser extension. If the user asks which version they have, it is ${v}.`] : [];",
      "  return /^\\d+(\\.\\d+){0,3}$/.test(v) ? [`You are Trust5 version ${v}, a browser extension. If the user asks which version they have, it is ${v}.`] : [];"
    ],
    [
      160,
      "  \"(Automatic reminder from OpenSidekick — not a reply from the user, and not approval for anything.) \" +",
      "  \"(Automatic reminder from Trust5 — not a reply from the user, and not approval for anything.) \" +"
    ]
  ],
  "src/background/decisions.js": [
    [
      20,
      "// they are tracking identifiers and OpenSidekick sends no telemetry.",
      "// they are tracking identifiers and Trust5 sends no telemetry."
    ],
    [
      77,
      "    headers[\"http-referer\"] = \"https://opensidekick.app\";",
      "    headers[\"http-referer\"] = \"https://trustfive.co.uk\";"
    ],
    [
      78,
      "    headers[\"x-title\"] = \"OpenSidekick\";",
      "    headers[\"x-title\"] = \"Trust5\";"
    ]
  ],
  "src/background/external.js": [
    [
      1,
      "// the native bridge (native/opensidekick-bridge.mjs). They are trusted less",
      "// the native bridge (native/trust5-bridge.mjs). They are trusted less"
    ],
    [
      21,
      "export const HOST_NAME = \"com.opensidekick.bridge\";",
      "export const HOST_NAME = \"com.trust5.bridge\";"
    ],
    [
      24,
      "const WHY = \"Asked by a program on this computer, through the OpenSidekick bridge\";",
      "const WHY = \"Asked by a program on this computer, through the Trust5 bridge\";"
    ],
    [
      150,
      "      const g = await groupTab(id, s.groupId, \"OpenSidekick · agent\");",
      "      const g = await groupTab(id, s.groupId, \"Trust5 · agent\");"
    ],
    [
      187,
      "  \"Not run: the OpenSidekick side panel is closed, so nobody can see or approve this. \" +",
      "  \"Not run: the Trust5 side panel is closed, so nobody can see or approve this. \" +"
    ],
    [
      192,
      "  if (!config.settings.enableExternal) return { error: \"Local agents are turned off in OpenSidekick settings.\" };",
      "  if (!config.settings.enableExternal) return { error: \"Local agents are turned off in Trust5 settings.\" };"
    ],
    [
      194,
      "    return { error: \"This OpenSidekick bridge is out of date. Run `node native/install.mjs <extension-id>` again from an updated copy.\" };",
      "    return { error: \"This Trust5 bridge is out of date. Run `node native/install.mjs <extension-id>` again from an updated copy.\" };"
    ],
    [
      222,
      "  if (!config.settings.enableExternal) return { error: \"Local agents are turned off in OpenSidekick settings.\" };",
      "  if (!config.settings.enableExternal) return { error: \"Local agents are turned off in Trust5 settings.\" };"
    ],
    [
      233,
      "  if (deps.isBusy()) return { error: \"OpenSidekick is running a chat task; try again when it finishes.\" };",
      "  if (deps.isBusy()) return { error: \"Trust5 is running a chat task; try again when it finishes.\" };"
    ],
    [
      327,
      "    if (deps.isBusy()) return { ok: false, error: \"OpenSidekick started a chat task meanwhile; try again when it finishes.\" };",
      "    if (deps.isBusy()) return { ok: false, error: \"Trust5 started a chat task meanwhile; try again when it finishes.\" };"
    ]
  ],
  "src/background/mcp.js": [
    [
      15,
      "    clientInfo: { name: \"OpenSidekick\", version: \"0.1\" },",
      "    clientInfo: { name: \"Trust5\", version: \"0.1\" },"
    ]
  ],
  "src/background/permissions.js": [
    [
      147,
      "      return { decision: \"block\", reason: `You have blocked OpenSidekick on ${originOf(url)}.` };",
      "      return { decision: \"block\", reason: `You have blocked Trust5 on ${originOf(url)}.` };"
    ],
    [
      157,
      "    return { decision: \"block\", reason: `You have blocked OpenSidekick on ${origin}.` };",
      "    return { decision: \"block\", reason: `You have blocked Trust5 on ${origin}.` };"
    ]
  ],
  "src/background/providers.js": [
    [
      71,
      " * Empirically probe a model for the two capabilities OpenSidekick needs: tool",
      " * Empirically probe a model for the two capabilities Trust5 needs: tool"
    ],
    [
      230,
      "  h[\"http-referer\"] = \"https://opensidekick.app\";",
      "  h[\"http-referer\"] = \"https://trustfive.co.uk\";"
    ],
    [
      231,
      "  h[\"x-title\"] = \"OpenSidekick\";",
      "  h[\"x-title\"] = \"Trust5\";"
    ]
  ],
  "src/background/service-worker.js": [
    [
      0,
      "// OpenSidekick background service worker (ES module).",
      "// Trust5 background service worker (ES module)."
    ],
    [
      94,
      "  \"Couldn't save this chat to History: OpenSidekick's browser storage is full. Delete some saved chats, or turn off chat history in Settings.\";",
      "  \"Couldn't save this chat to History: Trust5's browser storage is full. Delete some saved chats, or turn off chat history in Settings.\";"
    ],
    [
      290,
      "    id: \"ask-opensidekick\",",
      "    id: \"ask-trust5\","
    ],
    [
      291,
      "    title: 'Ask OpenSidekick about \"%s\"',",
      "    title: 'Ask Trust5 about \"%s\"',"
    ],
    [
      296,
      "    title: \"Summarize this page with OpenSidekick\",",
      "    title: \"Summarize this page with Trust5\","
    ],
    [
      436,
      "  if (info.menuItemId === \"ask-opensidekick\" && info.selectionText) {",
      "  if (info.menuItemId === \"ask-trust5\" && info.selectionText) {"
    ],
    [
      710,
      "  // named); otherwise the tab joins the chat's OpenSidekick group.",
      "  // named); otherwise the tab joins the chat's Trust5 group."
    ],
    [
      1007,
      "      title: \"OpenSidekick — \" + (title || \"Scheduled task\"),",
      "      title: \"Trust5 — \" + (title || \"Scheduled task\"),"
    ]
  ],
  "src/background/storage.js": [
    [
      0,
      "// Thin wrapper over chrome.storage.local for the OpenSidekick config object.",
      "// Thin wrapper over chrome.storage.local for the Trust5 config object."
    ]
  ],
  "src/background/tools.js": [
    [
      252,
      "    description: \"List the tabs you can work with: your OpenSidekick tab group plus your current tab (id, title, url, active).\",",
      "    description: \"List the tabs you can work with: your Trust5 tab group plus your current tab (id, title, url, active).\","
    ],
    [
      453,
      "    if (!url) return { ok: false, error: \"OpenSidekick navigates to http(s) addresses only.\" };",
      "    if (!url) return { ok: false, error: \"Trust5 navigates to http(s) addresses only.\" };"
    ],
    [
      463,
      "  if (!full) return { ok: false, error: \"OpenSidekick opens tabs to http(s) addresses only.\" };",
      "  if (!full) return { ok: false, error: \"Trust5 opens tabs to http(s) addresses only.\" };"
    ],
    [
      473,
      "// Put a tab in the chat's tab group, or a new \"OpenSidekick\" one when the old",
      "// Put a tab in the chat's tab group, or a new \"Trust5\" one when the old"
    ],
    [
      476,
      "export async function groupTab(tabId, groupId, title = \"OpenSidekick\") {",
      "export async function groupTab(tabId, groupId, title = \"Trust5\") {"
    ]
  ],
  "src/common/constants.js": [
    [
      0,
      "// Shared constants and defaults for OpenSidekick.",
      "// Shared constants and defaults for Trust5."
    ],
    [
      5,
      "export const STORAGE_KEY = \"opensidekick.config.v1\";",
      "export const STORAGE_KEY = \"trust5.config.v1\";"
    ],
    [
      12,
      "export const TASK_RUNS_KEY = \"opensidekick.taskRuns.v1\";",
      "export const TASK_RUNS_KEY = \"trust5.taskRuns.v1\";"
    ],
    [
      17,
      "export const SESSION_CONVO_KEY = \"opensidekick.conversation.v1\";",
      "export const SESSION_CONVO_KEY = \"trust5.conversation.v1\";"
    ],
    [
      21,
      "export const SESSION_PENDING_WF_KEY = \"opensidekick.pendingWorkflow.v1\";",
      "export const SESSION_PENDING_WF_KEY = \"trust5.pendingWorkflow.v1\";"
    ],
    [
      25,
      "export const PROMPT_HISTORY_KEY = \"opensidekick.promptHistory.v1\";",
      "export const PROMPT_HISTORY_KEY = \"trust5.promptHistory.v1\";"
    ],
    [
      31,
      "export const SESSION_MODEL_KEY = \"opensidekick.lastModel.v1\";",
      "export const SESSION_MODEL_KEY = \"trust5.lastModel.v1\";"
    ],
    [
      37,
      "export const SESSIONS_INDEX_KEY = \"opensidekick.sessions.v1\";",
      "export const SESSIONS_INDEX_KEY = \"trust5.sessions.v1\";"
    ],
    [
      38,
      "export const SESSION_BODY_PREFIX = \"opensidekick.session.v1.\";",
      "export const SESSION_BODY_PREFIX = \"trust5.session.v1.\";"
    ],
    [
      43,
      "export const SESSION_CONVO_META_KEY = \"opensidekick.conversationMeta.v1\";",
      "export const SESSION_CONVO_META_KEY = \"trust5.conversationMeta.v1\";"
    ],
    [
      47,
      "export const HISTORY_NOTICE_KEY = \"opensidekick.historyNotice.v1\";",
      "export const HISTORY_NOTICE_KEY = \"trust5.historyNotice.v1\";"
    ]
  ],
  "src/common/ui.css": [
    [
      0,
      "/* OpenSidekick shared UI layer ----------------------------------------------",
      "/* Trust5 shared UI layer ----------------------------------------------"
    ],
    [
      19,
      "  --os-paper: #f5f5f4;",
      "  --os-paper: #f5faf7;"
    ],
    [
      21,
      "  --os-surface-2: #fafaf9;",
      "  --os-surface-2: #f8fcf9;"
    ],
    [
      22,
      "  --os-sunken: #ecebe9;",
      "  --os-sunken: #e9f2ec;"
    ],
    [
      24,
      "  --os-hover: rgba(28, 25, 23, 0.06);",
      "  --os-hover: rgba(18, 60, 43, 0.06);"
    ],
    [
      27,
      "  --os-line: #e7e5e4;",
      "  --os-line: #dae9df;"
    ],
    [
      28,
      "  --os-line-2: #d6d3d1;",
      "  --os-line-2: #c8dcd0;"
    ],
    [
      29,
      "  --os-line-strong: #8a8580;",
      "  --os-line-strong: #6e8f7c;"
    ],
    [
      32,
      "  --os-ink: #1c1917;",
      "  --os-ink: #123c2b;"
    ],
    [
      33,
      "  --os-ink-soft: #44403c;",
      "  --os-ink-soft: #2e5542;"
    ],
    [
      34,
      "  --os-muted: #6b6763;",
      "  --os-muted: #60756a;"
    ],
    [
      37,
      "  --os-accent: #4f46e5;",
      "  --os-accent: #087c46;"
    ],
    [
      38,
      "  --os-accent-hover: #4338ca;",
      "  --os-accent-hover: #066b3c;"
    ],
    [
      39,
      "  --os-accent-ink: #4338ca;",
      "  --os-accent-ink: #087c46;"
    ],
    [
      40,
      "  --os-accent-soft: #eef0fe;",
      "  --os-accent-soft: #e7f3ec;"
    ],
    [
      41,
      "  --os-accent-ring: rgba(79, 70, 229, 0.2);",
      "  --os-accent-ring: rgba(8, 124, 70, 0.2);"
    ],
    [
      131,
      "    --os-accent: #8b7dff;",
      "    --os-accent: #34d27b;"
    ],
    [
      132,
      "    --os-accent-hover: #9d91ff;",
      "    --os-accent-hover: #4ade80;"
    ],
    [
      133,
      "    --os-accent-ink: #b4aaff;",
      "    --os-accent-ink: #6ee7a0;"
    ],
    [
      134,
      "    --os-accent-soft: #262441;",
      "    --os-accent-soft: #14301f;"
    ],
    [
      135,
      "    --os-accent-ring: rgba(139, 125, 255, 0.3);",
      "    --os-accent-ring: rgba(52, 210, 123, 0.3);"
    ],
    [
      178,
      "  --os-accent: #8b7dff;",
      "  --os-accent: #34d27b;"
    ],
    [
      179,
      "  --os-accent-hover: #9d91ff;",
      "  --os-accent-hover: #4ade80;"
    ],
    [
      180,
      "  --os-accent-ink: #b4aaff;",
      "  --os-accent-ink: #6ee7a0;"
    ],
    [
      181,
      "  --os-accent-soft: #262441;",
      "  --os-accent-soft: #14301f;"
    ],
    [
      182,
      "  --os-accent-ring: rgba(139, 125, 255, 0.3);",
      "  --os-accent-ring: rgba(52, 210, 123, 0.3);"
    ]
  ],
  "src/content/content-script.js": [
    [
      0,
      "// OpenSidekick content script (NOT an ES module — runs in the page's isolated",
      "// Trust5 content script (NOT an ES module — runs in the page's isolated"
    ],
    [
      9,
      "  if (window.__opensidekick_cs_loaded) return;",
      "  if (window.__trust5_cs_loaded) return;"
    ],
    [
      10,
      "  window.__opensidekick_cs_loaded = true;",
      "  window.__trust5_cs_loaded = true;"
    ],
    [
      134,
      "      // Never expose OpenSidekick's own on-page overlay to the model.",
      "      // Never expose Trust5's own on-page overlay to the model."
    ],
    [
      135,
      "      if (el.closest(\"#opensidekick-overlay\")) continue;",
      "      if (el.closest(\"#trust5-overlay\")) continue;"
    ],
    [
      166,
      "      if (el.closest(\"#opensidekick-overlay\")) continue;",
      "      if (el.closest(\"#trust5-overlay\")) continue;"
    ],
    [
      767,
      "    if (!el || el.closest(\"#opensidekick-overlay\")) return;",
      "    if (!el || el.closest(\"#trust5-overlay\")) return;"
    ],
    [
      854,
      "    const ID = \"opensidekick-overlay\";",
      "    const ID = \"trust5-overlay\";"
    ],
    [
      861,
      "    document.documentElement.setAttribute(\"data-opensidekick-shown\", \"1\");",
      "    document.documentElement.setAttribute(\"data-trust5-shown\", \"1\");"
    ],
    [
      890,
      "    if (label) label.textContent = msg.label || \"OpenSidekick is working…\";",
      "    if (label) label.textContent = msg.label || \"Trust5 is working…\";"
    ]
  ],
  "src/options/options.html": [
    [
      5,
      "    <title>OpenSidekick Settings</title>",
      "    <title>Trust5 Settings</title>"
    ],
    [
      29,
      "          OpenSidekick",
      "          Trust5"
    ],
    [
      33,
      "          <a class=\"txt\" href=\"https://opensidekick.app\" target=\"_blank\" rel=\"noopener\">",
      "          <a class=\"txt\" href=\"https://trustfive.co.uk\" target=\"_blank\" rel=\"noopener\">"
    ],
    [
      34,
      "            opensidekick.app <svg class=\"ic\"><use href=\"#ic-external\" /></svg>",
      "            trustfive.co.uk <svg class=\"ic\"><use href=\"#ic-external\" /></svg>"
    ],
    [
      78,
      "                OpenSidekick drives your browser by <strong>calling tools</strong>",
      "                Trust5 drives your browser by <strong>calling tools</strong>"
    ],
    [
      193,
      "              <p class=\"hint\">Not available in Firefox yet. Install the bridge once from a copy of the OpenSidekick repo: <code>node native/install.mjs &lt;extension id&gt;</code>. It prints the line to add to your agent, e.g. <code>claude mcp add opensidekick -- node ~/.opensidekick/opensidekick-bridge.mjs --mcp</code>. The agent never sees your own tabs, only the ones it opens, in a window of its own. Every call is logged in the side panel. Turning this on asks the browser for permission to talk to the bridge program. Keep the side panel open: with it closed, nothing runs.</p>",
      "              <p class=\"hint\">Not available in Firefox yet. Install the bridge once from a copy of the Trust5 repo: <code>node native/install.mjs &lt;extension id&gt;</code>. It prints the line to add to your agent, e.g. <code>claude mcp add trust5 -- node ~/.trust5/trust5-bridge.mjs --mcp</code>. The agent never sees your own tabs, only the ones it opens, in a window of its own. Every call is logged in the side panel. Turning this on asks the browser for permission to talk to the bridge program. Keep the side panel open: with it closed, nothing runs.</p>"
    ],
    [
      393,
      "          Keys and history stay in this browser — OpenSidekick has no account and",
      "          Keys and history stay in this browser — Trust5 has no account and"
    ]
  ],
  "src/options/options.js": [
    [
      523,
      "      verdict = `<span class=\"test-line ok\">This model can drive OpenSidekick.${r.vision.status === \"ok\" ? \" Vision works too.\" : \"\"}</span>`;",
      "      verdict = `<span class=\"test-line ok\">This model can drive Trust5.${r.vision.status === \"ok\" ? \" Vision works too.\" : \"\"}</span>`;"
    ]
  ],
  "src/sidepanel/sidepanel.html": [
    [
      5,
      "    <title>OpenSidekick</title>",
      "    <title>Trust5</title>"
    ],
    [
      80,
      "        <span>OpenSidekick</span>",
      "        <span>Trust5</span>"
    ]
  ],
  "src/sidepanel/sidepanel.js": [
    [
      970,
      "    ? `<strong>${who}</strong>, a program on this computer, wants to use this browser through the OpenSidekick bridge. It works only in tabs it opens. Reading a new site, acting on a page and risky actions ask here first.`",
      "    ? `<strong>${who}</strong>, a program on this computer, wants to use this browser through the Trust5 bridge. It works only in tabs it opens. Reading a new site, acting on a page and risky actions ask here first.`"
    ],
    [
      974,
      "    ? `OpenSidekick wants to call the tool <strong>${escapeHtml(req.toolName || \"\")}</strong> on your MCP server <span class=\"origin\">${escapeHtml(req.serverName || \"\")}</span>.`",
      "    ? `Trust5 wants to call the tool <strong>${escapeHtml(req.toolName || \"\")}</strong> on your MCP server <span class=\"origin\">${escapeHtml(req.serverName || \"\")}</span>.`"
    ],
    [
      976,
      "      ? `You're in <strong>only-allowed-sites</strong> mode and <span class=\"origin\">${escapeHtml(req.origin)}</span> isn't on your list. OpenSidekick wants to <strong>${escapeHtml(action)}</strong> here.`",
      "      ? `You're in <strong>only-allowed-sites</strong> mode and <span class=\"origin\">${escapeHtml(req.origin)}</span> isn't on your list. Trust5 wants to <strong>${escapeHtml(action)}</strong> here.`"
    ],
    [
      977,
      "      : `OpenSidekick wants to <strong>${escapeHtml(action)}</strong> on <span class=\"origin\">${escapeHtml(req.origin)}</span>.`;",
      "      : `Trust5 wants to <strong>${escapeHtml(action)}</strong> on <span class=\"origin\">${escapeHtml(req.origin)}</span>.`;"
    ]
  ]
}

for path, pairs in CHANGES.items():
    p = os.path.join(ROOT, path)
    lines = open(p, encoding="utf-8").read().split("\n")
    for idx, old, new in pairs:
        if idx >= len(lines) or lines[idx] != old:
            raise SystemExit("rebrand: upstream drift in " + path + " at line " + str(idx))
        lines[idx] = new
    open(p, "w", encoding="utf-8").write("\n".join(lines))
print("rebrand applied: " + str(len(CHANGES)) + " files")
