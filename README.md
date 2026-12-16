# Trust5 browser extension

Trust5 is a bring-your-own-LLM browser agent: it reads and acts on web pages
using any model you choose, and your keys stay in your browser.

Built on the open-source OpenSidekick project (MIT), rebranded for Trust5
with the Trust5 logo and colour scheme. Upstream source and releases:
https://github.com/esterhuizen/opensidekick

Brand: https://trustfive.co.uk

## v0.9.0 — feature parity with the big agents

Built after lining up what browser-use, Agent Zero, Meta's Muse, and Grok's
agent mode actually do, and porting the ideas to a bring-your-own-key extension
(no decompiling anything: open-source code and public docs only).

**Long-term memory** (Agent Zero / Grok memory). The agent has
`memory_save` / `memory_search` / `memory_forget` tools. Saved facts ride into
every chat's system prompt ("What you remember about the user"), stored in
chrome.storage.local — capped, keyword-searchable, never synced anywhere. Say
"remember I prefer trains" and it sticks across chats; say "forget that" and
it goes.

**Sub-agent delegation** (Agent Zero / Grok DeepSearch). `delegate_task` hands
2-5 research sub-tasks to sub-agents that run in parallel with fresh context
windows, do their own web searches, and report condensed findings back to the
lead agent. Needs the web-search key; no tabs touched, so parallel sub-agents
can't race each other on the page.

**Element badges** (browser-use set-of-marks). `highlight_elements` draws
numbered badges on the page over the exact refs from the last `read_page`, so
the user can see which button is "14" before the agent clicks it; badges clear
on the next read or page change. `clear_highlights` removes them.

**Voice** (Grok voice mode, browser-built-in engines). A mic button in the
composer for dictation (Chrome's SpeechRecognition) and a speaker toggle that
reads finished replies aloud (speechSynthesis). No service, no key; the mic
button simply stays hidden where the engine doesn't exist.

Toolset is now 31 tools (23 classic + web_search, generate_image, the three
memory tools, highlight/clear, and delegate_task). Tests: 53 passing
(12 new memory tests).

## v0.8.1 — the two big chat-assistant features

**Web search with citations.** Settings → Web search: paste a Tavily or Brave
Search API key and the agent gets a `web_search` tool. Results are numbered,
the agent cites them inline as [1], [2], and the final reply carries a Sources
list the side panel renders as links — inline citations included, in live
chats and restored ones alike.

**Image generation.** Settings → Image generation: switch it on with an
OpenAI-compatible provider active and the agent gets a `generate_image` tool.
The image appears in the chat in its own bubble. It uses the active
provider's `/images/generations` endpoint (OpenAI direct — `gpt-image-1` or
`dall-e-3`); it never goes back into the model's context, and it is not
persisted into saved chats.

Both tools are off by default and only appear when configured — the toolset
stays exactly the classic's otherwise (all 23 original tools verified present).

Also in 0.8.1: the **+ menu is tidied** — single-line items with clean section
heads (Add to this chat / This site / Trust5), hover accents, a focus ring, and
static markup wired once instead of rebuilt on every open.

## v0.8.0 — a plus, and everything behind it

The chat surface is now minimal, like a chat assistant's: the Trust5 brand and
model line at the top, the messages, and a composer holding only a **+** and
Send. Every feature lives behind the +:

- **Attach files** / **Attach folder** — text and code files as context on the
  next message (up to 20 files from a folder pick; build output, dependency
  trees and lock files skipped; 60k chars per file, 240k per send).
- **Set a goal** — one line of intent on every request until you clear it.
- **Plan first** — approval mode set to "Plan".
- **Saved prompts** — the "/" prompts in a list.
- **Site rules** — what Trust5 may do on this page's site.
- **Record a workflow**, **Saved workflows**, **Chat history**, **New chat**,
  **Settings**.

Everything else from the classic is unchanged: the browser agent with
read/click/type tools, MCP servers with tool execution, plan/ask/auto
approval, permission cards, injection detection, sessions, syntax-highlighted
markdown, and the model presets. The Trust5 palette is the website's own:
deep green ink #123c2b on mint-white #f5faf7 with brand green #087c46.

Pure modules are unit-tested (`npm test`, 41 tests).

Licensed under the MIT License (see LICENSE, which retains the upstream
OpenSidekick contributors notice as required by the license).
