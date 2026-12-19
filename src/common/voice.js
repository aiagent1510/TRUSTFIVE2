// Trust5 Voice — the Jarvis engine. Free by design: it speaks through the
// speech synthesiser every Chrome install already ships (Web Speech API),
// so there is no key to get, no signup, no quota, and nothing leaves the
// browser. The catalog's voice tier (ElevenLabs, Cartesia, Kokoro, Piper…)
// covers paid/local upgrades; this module is the engine everything shares —
// the side panel's read-aloud, Scout's spoken answers, and the Voice
// section's Test button.
//
// Pure text-shaping functions live here so node can test them; the speaking
// parts take their browser dependencies as arguments.

/** The line the Test button says — Jarvis greeting, zero dependencies. */
export const JARVIS_LINE =
  "At your service. Trust5 voice online — ask me anything, and I will answer out loud.";

export function clampNum(v, min, max, fallback) {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

/**
 * Markdown → speakable text. Code becomes a spoken "(code block)" so the
 * engine doesn't read out backticks and semicolons; links read their label;
 * emphasis characters vanish; tables collapse to commas.
 */
export function stripMarkdownForSpeech(text) {
  return String(text || "")
    .replace(/```[\s\S]*?```/g, " (code block) ")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/^>\s?/gm, "")
    .replace(/\|/g, ", ")
    .replace(/^-{3,}$/gm, "")
    .replace(/[*_~]+/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** Sentence-ish pieces of text, in order, never empty strings. */
function sentencesOf(clean) {
  const out =
    clean.match(/[^.!?…]+[.!?…]+["'”’)\]]*\s*|[^.!?…]+$/g)?.map((s) => s.trim()).filter(Boolean) || [];
  return out.length ? out : [clean];
}

/**
 * Split text into speech-sized chunks. Chrome truncates very long
 * utterances mid-word, so we queue one utterance per chunk instead — the
 * pauses land on sentence boundaries, so it sounds deliberate, not broken.
 * Cuts at [.!?…] then [;,:] then hard-splits anything still over `max`.
 */
export function splitForSpeech(text, max = 200) {
  const clean = String(text || "").trim();
  if (!clean) return [];
  const pieces = [];
  for (const sentence of sentencesOf(clean)) {
    let rest = sentence;
    while (rest.length > max) {
      // Prefer a comma or semicolon before the hard limit, else a word
      // boundary, else the limit itself.
      let cut = -1;
      for (const punct of ["; ", ", "]) {
        const at = rest.lastIndexOf(punct, max);
        if (at > max * 0.4) { cut = at; break; }
      }
      if (cut < 0) {
        cut = rest.lastIndexOf(" ", max);
        if (cut < max * 0.5) cut = max;
      }
      pieces.push(rest.slice(0, cut + 1).trim());
      rest = rest.slice(cut + 1).trim();
    }
    if (rest) pieces.push(rest);
  }
  // Merge sentence pieces into chunks up to `max` — full chunks, natural pace.
  const chunks = [];
  let buf = "";
  for (const piece of pieces) {
    if (buf && (buf + " " + piece).length > max) {
      chunks.push(buf);
      buf = "";
    }
    buf = buf ? `${buf} ${piece}` : piece;
  }
  if (buf) chunks.push(buf);
  return chunks.filter(Boolean);
}

/** markdown-stripped, speech-chunked — one call for speakable pieces. */
export function speechChunks(text, max = 200) {
  return splitForSpeech(stripMarkdownForSpeech(text), max);
}

/**
 * Pick the configured voice out of the system list. Exact voiceURI match
 * wins; "" (or no match) leaves it to the browser default, which is the
 * most sensible voice for the user's OS anyway.
 */
export function pickVoice(voices, voiceURI) {
  if (!Array.isArray(voices) || !voiceURI) return null;
  return voices.find((v) => v.voiceURI === voiceURI) || null;
}

/**
 * Speak `text` with the shared Trust5 voice settings.
 *   settings: { voiceURI, rate, pitch, volume }  (config.voice's shape)
 *   ctx: { synth, voices, Utterance, onStart, onEnd } — all optional; the
 *        page context fills them from window when omitted.
 * Returns a handle { stop() } or null when there's nothing to say / no
 * engine. Cancels whatever was speaking before — one voice at a time.
 */
export function speakText(text, settings = {}, ctx = {}) {
  const synth =
    ctx.synth ||
    (typeof window !== "undefined" && window.speechSynthesis) ||
    (typeof globalThis.speechSynthesis !== "undefined" ? globalThis.speechSynthesis : null);
  if (!synth) return null;
  const Utterance =
    ctx.Utterance || (typeof window !== "undefined" && window.SpeechSynthesisUtterance);
  if (!Utterance) return null;
  const chunks = speechChunks(text, 200);
  if (!chunks.length) return null;
  synth.cancel();
  const voices =
    ctx.voices || (typeof synth.getVoices === "function" ? (synth.getVoices() || []) : []);
  const voice = pickVoice(voices, settings.voiceURI);
  ctx.onStart?.();
  const fire = (fn) => {
    try { fn(); } catch { /* listener errors never break speech */ }
  };
  const utterances = chunks.map((chunk, i) => {
    const u = new Utterance(chunk);
    if (voice) u.voice = voice;
    u.rate = clampNum(settings.rate, 0.5, 2, 1);
    u.pitch = clampNum(settings.pitch, 0.5, 1.5, 1);
    u.volume = clampNum(settings.volume, 0, 1, 1);
    if (i === chunks.length - 1) {
      u.onend = () => fire(() => ctx.onEnd?.());
      u.onerror = () => fire(() => ctx.onEnd?.());
    }
    return u;
  });
  for (const u of utterances) synth.speak(u);
  return { stop: () => { try { synth.cancel(); } catch {} ctx.onEnd?.(); } };
}

/** Silence, everywhere. Safe to call with nothing speaking. */
export function stopSpeech(synth) {
  const s =
    synth || (typeof window !== "undefined" && window.speechSynthesis) ||
    (typeof globalThis.speechSynthesis !== "undefined" ? globalThis.speechSynthesis : null);
  try { s?.cancel?.(); } catch {}
}

/**
 * Dictation (speech → text) for the mic buttons. Chromium-only
 * (SpeechRecognition), so callers keep their mic button hidden where the
 * API doesn't exist rather than dead. `opts`: { lang, continuous, onState,
 * onResult } where onState(false|true) marks listening and onResult gets
 * each final transcript chunk.
 * Returns { start(), stop() } or null when unsupported.
 */
export function createDictation(opts = {}) {
  const SR =
    opts.SpeechRecognition ||
    (typeof window !== "undefined" && (window.SpeechRecognition || window.webkitSpeechRecognition));
  if (!SR) return null;
  let rec = null;
  let live = false;
  return {
    start() {
      if (live) return;
      try { rec = new SR(); } catch { return; }
      rec.lang = opts.lang || navigator.language || "en-GB";
      rec.continuous = opts.continuous !== false;
      rec.interimResults = false;
      rec.onstart = () => { live = true; opts.onState?.(true); };
      rec.onerror = () => { live = false; opts.onState?.(false); };
      rec.onend = () => { live = false; opts.onState?.(false); };
      rec.onresult = (e) => {
        for (let i = e.resultIndex; i < e.results.length; i++) {
          if (e.results[i].isFinal) opts.onResult?.(e.results[i][0].transcript || "");
        }
      };
      try { rec.start(); } catch { /* already started */ }
    },
    stop() {
      try { rec?.stop(); } catch { /* already stopped */ }
      live = false;
      opts.onState?.(false);
    },
    get listening() { return live; },
  };
}
