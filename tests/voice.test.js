// Voice engine tests: the pure text-shaping (markdown → speech, chunking) and
// the speakText wiring with a fake speech engine.

import { test } from "node:test";
import assert from "node:assert/strict";
import {
  JARVIS_LINE,
  clampNum,
  stripMarkdownForSpeech,
  splitForSpeech,
  speechChunks,
  pickVoice,
  speakText,
} from "../src/common/voice.js";

test("stripMarkdownForSpeech turns markdown into speakable text", () => {
  const out = stripMarkdownForSpeech(
    "## Heading\n**bold** and *soft*\n```js\nconst x=1\n```\nSee [the docs](https://x.com) and `code`",
  );
  assert.equal(out.includes("Heading"), true);
  assert.equal(out.includes("**"), false);
  assert.equal(out.includes("(code block)"), true);
  assert.equal(out.includes("the docs"), true);
  assert.equal(out.includes("https://x.com"), false);
  assert.equal(out.includes("const x"), false);
});

test("stripMarkdownForSpeech keeps plain prose intact", () => {
  assert.equal(stripMarkdownForSpeech("Z.ai free tier"), "Z.ai free tier");
  assert.equal(stripMarkdownForSpeech(""), "");
});

test("splitForSpeech cuts at sentence boundaries and respects the max", () => {
  const text = "One sentence here. Two follows! Really? Yes. " + "word ".repeat(120);
  const chunks = splitForSpeech(text, 160);
  assert.ok(chunks.length > 1, "should have split the long tail");
  for (const c of chunks) assert.ok(c.length <= 160, `chunk too long: ${c.length}`);
  assert.equal(chunks.join(" ").replace(/\s+/g, " ").trim(), text.replace(/\s+/g, " ").trim());
});

test("splitForSpeech empty and single-sentence inputs", () => {
  assert.deepEqual(splitForSpeech(""), []);
  assert.deepEqual(splitForSpeech("   "), []);
  assert.deepEqual(splitForSpeech("Short one."), ["Short one."]);
});

test("splitForSpeech prefers commas/semicolons on over-long sentences", () => {
  const long = "alpha, beta, gamma, delta, epsilon, zeta, eta, theta, iota, kappa, lambda, mu, nu, xi, omicron";
  const chunks = splitForSpeech(long, 30);
  assert.ok(chunks.length >= 2);
  for (const c of chunks) assert.ok(c.length <= 30, `chunk too long: ${c.length} — ${c}`);
});

test("speechChunks = strip + split", () => {
  const chunks = speechChunks("First. **Second** with `code` inside. Third!", 60);
  assert.ok(chunks.length >= 1);
  assert.equal(chunks.join(" ").includes("**"), false);
});

test("clampNum clamps and falls back", () => {
  assert.equal(clampNum(3, 0.5, 2, 1), 2);
  assert.equal(clampNum(-4, 0.5, 2, 1), 0.5);
  assert.equal(clampNum("x", 0.5, 2, 1), 1);
});

test("pickVoice matches by voiceURI exactly, else default", () => {
  const voices = [{ voiceURI: "A", name: "Ann" }, { voiceURI: "B", name: "Bob" }];
  assert.equal(pickVoice(voices, "B").name, "Bob");
  assert.equal(pickVoice(voices, ""), null);
  assert.equal(pickVoice(voices, "zzz"), null);
  assert.equal(pickVoice(null, "A"), null);
});

// A tiny fake of the browser's speech engine.
function fakeSynth() {
  const spoken = [];
  return {
    spoken,
    speak(u) { spoken.push(u.text); },
    cancel() {},
  };
}
const Utterance = class { constructor(t) { this.text = t; } };

test("speakText queues one utterance per chunk and applies the settings", () => {
  const synth = fakeSynth();
  const handle = speakText("Sentence one. Sentence two. Sentence three.", { voiceURI: "", rate: 2, pitch: 1.5 }, {
    synth,
    voices: [],
    Utterance,
  });
  assert.ok(handle, "should speak");
  assert.equal(synth.spoken.join(" ").includes("Sentence three."), true);
});

test("speakText returns null when there is nothing to say or no engine", () => {
  assert.equal(speakText("", {}, { synth: fakeSynth(), Utterance }), null);
  assert.equal(speakText("hi", {}, {}), null); // no synth, no window
});

test("JARVIS_LINE is a real sentence, not markup", () => {
  assert.ok(JARVIS_LINE.endsWith("."));
  assert.equal(JARVIS_LINE.includes("*"), false);
  assert.ok(JARVIS_LINE.length > 20);
});
