// Live provider-picker search tests: ranked type-ahead over the whole
// catalog — "z.ai" surfaces Z.ai, "free" drops the free tier, the voice
// section exists, and typos still find their target by character order.

import { test } from "node:test";
import assert from "node:assert/strict";
import {
  PROVIDER_CATALOG,
  searchCatalogRanked,
  catalogEntry,
  catalogCount,
} from "../src/common/provider-catalog.js";

test("catalog keeps growing — 115+ providers now", () => {
  assert.ok(catalogCount() >= 115, `only ${catalogCount()} entries`);
  assert.equal(catalogCount(), PROVIDER_CATALOG.length);
});

test("typing \"z.ai\" puts Z.ai first, both entries follow", () => {
  const hits = searchCatalogRanked("z.ai");
  assert.equal(hits[0].id, "zai");
  assert.ok(hits.some((p) => p.id === "zai-anthropic"));
});

test("typing \"free\" matches every provider tagged free (plus name hits)", () => {
  const hits = searchCatalogRanked("free");
  assert.ok(hits.length >= 20, `${hits.length} free matches`);
  for (const h of hits.slice(0, 10)) {
    const expected = h.tags.includes("free") || h.name.toLowerCase().includes("free") || h.note.toLowerCase().includes("free");
    assert.ok(expected, `${h.id} matched without any free signal`);
  }
});

test("the voice tier is in the catalog and findable by \"voice\"", () => {
  const hits = searchCatalogRanked("voice");
  assert.ok(hits.length >= 8, `${hits.length} voice matches`);
  for (const id of ["elevenlabs", "cartesia", "piper", "kokoro", "webspeech"]) {
    const entry = catalogEntry(id);
    assert.ok(entry, `missing ${id}`);
    assert.ok(entry.tags.includes("voice"), `${id} not tagged voice`);
  }
});

test("new chat providers are present", () => {
  for (const id of ["ollama-cloud", "abacus", "gcore", "cometapi", "nscale"]) {
    assert.ok(catalogEntry(id), `missing ${id}`);
  }
  assert.equal(catalogEntry("ollama-cloud").baseUrl, "https://ollama.com/v1");
});

test("ranked search ranks exact-name hits above note hits", () => {
  const hits = searchCatalogRanked("groq");
  assert.equal(hits[0].id, "groq");
});

test("partial prefixes and typos still match (subsequence fallback)", () => {
  assert.ok(searchCatalogRanked("eleven").some((p) => p.id === "elevenlabs"));
  assert.ok(searchCatalogRanked("kok").some((p) => p.id === "kokoro"));
  assert.ok(searchCatalogRanked("glm").some((p) => p.id === "zai" || p.id === "bigmodel"));
});

test("multi-term queries AND: \"cheap eu\" stays inside cheap+EU", () => {
  const hits = searchCatalogRanked("cheap eu");
  assert.ok(hits.length >= 2);
  for (const h of hits) {
    const ok = (h.tags.includes("eu") || h.note.toLowerCase().includes(" eu")) &&
               (h.tags.includes("cheap") || h.note.toLowerCase().includes("cheap"));
    // Every hit must be defensible: eu-tagged AND cheap somewhere.
    assert.ok(ok, `${h.id} matched "cheap eu" weakly`);
  }
});

test("empty query returns the full catalog in catalog order", () => {
  assert.equal(searchCatalogRanked("").length, PROVIDER_CATALOG.length);
  assert.equal(searchCatalogRanked("  ").length, PROVIDER_CATALOG.length);
});

test("garbage queries return nothing rather than everything", () => {
  assert.equal(searchCatalogRanked("zzzzqqq").length, 0);
});
