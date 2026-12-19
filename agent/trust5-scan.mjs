#!/usr/bin/env node
// Trust5 whole-disk key scanner — companion agent.
//
// A browser extension can only read folders you hand it through a picker.
// This script has real disk access, so it can sweep an entire PC, laptop,
// or any mounted network share in one pass. You run it on YOUR machines,
// it writes ONE local file, and nothing is sent anywhere.
//
// Usage (Node 18+, no dependencies):
//   node trust5-scan.mjs                       # scans your home directory
//   node trust5-scan.mjs C:\ D:\               # whole Windows drives
//   node trust5-scan.mjs /                     # whole Linux disk
//   node trust5-scan.mjs --net                  # discover every machine on
//                                               # your network (IP sweep,
//                                               # port + banner probe) →
//                                               # trust5-hosts.json
//   node trust5-scan.mjs --net 192.168.1.0/24   # one specific subnet
//   node trust5-scan.mjs //NAS/media /mnt/backup  # network shares / mounts
//   node trust5-scan.mjs --out my-keys.json C:\
//
// Then: Trust5 options → Key Vault → "Import agent file…" → pick the JSON.
//
// Output: trust5-keys.json next to the script (or --out PATH). It contains
// key candidates + where each was found. Treat that file like a password
// list: keep it local, delete it after importing if you don't need it.
//
// v0.9.6: archives are opened and swept too — .zip, .tar, .tar.gz/.tgz,
// single .gz files, and zip-disguised containers (.docx, .xlsx, .pptx,
// .jar, .apk, .odt, .ods, .whl) — one level of nesting deep. So keys
// hiding in server backups, config bundles, Word/Excel docs and packaged
// apps are found, not skipped.

import { readdir, stat, readFile, writeFile } from "node:fs/promises";
import { join, basename } from "node:path";
import { homedir } from "node:os";
import process from "node:process";
import { inflateRawSync, gunzipSync } from "node:zlib";

// ── Key shapes (kept in sync with src/common/keyscan.js) ────────────────
const KEY_PATTERNS = [
  { re: /sk-ant-[A-Za-z0-9_-]{16,}/g, provider: "anthropic" },
  { re: /sk-or-(?:v1-)?[A-Za-z0-9]{24,}/g, provider: "openrouter" },
  { re: /sk-teamo-[A-Za-z0-9_-]{16,}/g, provider: "teamorouter" },
  { re: /gsk_[A-Za-z0-9]{20,}/g, provider: "groq" },
  { re: /AIza[A-Za-z0-9_-]{30,}/g, provider: "google" },
  { re: /hf_[A-Za-z0-9]{30,}/g, provider: "huggingface" },
  { re: /xai-[A-Za-z0-9_-]{20,}/g, provider: "xai" },
  { re: /nvli-[A-Za-z0-9]{20,}/g, provider: "nvidia" },
  { re: /tgp_v1_[A-Za-z0-9_-]{20,}/g, provider: "together" },
  { re: /csk[0-9a-z]{24,}/g, provider: "cerebras" },
  { re: /r8_[A-Za-z0-9]{20,}/g, provider: "replicate" },
  { re: /ghp_[A-Za-z0-9]{30,}/g, provider: "github-models" },
  { re: /github_pat_[A-Za-z0-9_]{30,}/g, provider: "github-models" },
  { re: /sk-[A-Za-z0-9_-]{24,}/g, provider: null }, // generic last
];

const ENV_NAME_RE = /([A-Z0-9_]{3,}(?:API_?KEY|_TOKEN|_SECRET|_KEY))\s*[:=]\s*["']?([A-Za-z0-9_\-\.]{16,})["']?/g;
const LABELLED_VALUE_RE = /(?:api[_-]?key|token|bearer)["']?\s*[:=]\s*["']([A-Za-z0-9_\-\.]{20,})["']/gi;

const ENV_VAR_PROVIDERS = {
  OPENAI_API_KEY: "openai", ANTHROPIC_API_KEY: "anthropic",
  GEMINI_API_KEY: "google", GOOGLE_API_KEY: "google",
  GROQ_API_KEY: "groq", OPENROUTER_API_KEY: "openrouter",
  DEEPSEEK_API_KEY: "deepseek", MISTRAL_API_KEY: "mistral",
  COHERE_API_KEY: "cohere", HF_TOKEN: "huggingface",
  HUGGINGFACE_API_KEY: "huggingface", XAI_API_KEY: "xai", GROK_API_KEY: "xai",
  TOGETHER_API_KEY: "together", FIREWORKS_API_KEY: "fireworks",
  DEEPINFRA_API_KEY: "deepinfra", CEREBRAS_API_KEY: "cerebras",
  NVIDIA_API_KEY: "nvidia", GITHUB_TOKEN: "github-models", GH_TOKEN: "github-models",
  TEAMOROUTER_API_KEY: "teamorouter", REQUESTY_API_KEY: "requesty",
  VENICE_API_KEY: "venice", PERPLEXITY_API_KEY: "perplexity",
  ZAI_API_KEY: "zai", Z_AI_API_KEY: "zai", GLM_API_KEY: "zai",
  QWEN_API_KEY: "qwen-cn", DASHSCOPE_API_KEY: "qwen-cn",
  MOONSHOT_API_KEY: "moonshot-intl", CLOUDFLARE_API_TOKEN: "cloudflare",
  NEBIUS_API_KEY: "nebius", SAMBANOVA_API_KEY: "sambanova",
};

const PLACEHOLDERS = new Set([
  "your_api_key_here", "your-api-key", "xxx", "changeme",
  "insert-your-api-key", "sk-your-key", "test", "replace_me",
]);

const SCAN_EXTENSIONS = new Set([
  "env", "json", "yaml", "yml", "toml", "ini", "cfg", "conf", "txt", "md",
  "js", "ts", "py", "sh", "bashrc", "zshrc", "profile", "example", "keys",
  "secret", "secrets", "auth", "config", "properties", "npmrc", "netrc",
  // v0.9.6 — the "folders, files and docs" set: CSV exports, server logs,
  // XML, SQL dumps, config backups, kubeconfigs, macOS plists.
  "csv", "log", "xml", "sql", "bak", "dat", "kube", "plist", "rst",
]);

const SKIP_DIRS = new Set([
  "node_modules", ".git", "__pycache__", "dist", "build", ".venv", "venv",
  "site-packages", "System Volume Information", "$Recycle.Bin",
  "Windows", "Program Files", "Program Files (x86)", "ProgramData",
]);

const MAX_FILE_BYTES = 524_288; // 512 KB per text file
const MAX_ARCHIVE_BYTES = 128 * 1024 * 1024; // archives can be much bigger
const MAX_FILES = 200_000;
const MAX_ARCHIVE_DEPTH = 2; // zip inside a tar inside a tgz — enough

// Zip-family containers whose ENTRIES are scannable text/xml/json once
// opened (Word/Excel docs are zips of XML; jars/apks/whls are zips of code).
const ZIP_LIKE = new Set(["zip", "docx", "xlsx", "pptx", "jar", "apk", "odt", "ods", "epub", "whl"]);
const TAR_LIKE = new Set(["tar", "tgz"]);

// Which container a filename is, if any: zip-family (incl. docx/xlsx/jar/
// apk — all zips of scannable XML/JSON/code), tar-family, gzipped single
// file, or gzipped tar. Null = plain file.
export function archiveKind(name) {
  const n = String(name || "").toLowerCase();
  const dot = n.lastIndexOf(".");
  const ext = dot !== -1 ? n.slice(dot + 1) : "";
  if (n.endsWith(".tar.gz") || n.endsWith(".tgz")) return "targz";
  if (TAR_LIKE.has(ext)) return "tar";
  if (ZIP_LIKE.has(ext)) return "zip";
  if (ext === "gz") return "gz";
  return null;
}

// Minimal central-directory ZIP reader — no dependencies, stored + deflated
// entries. Corrupt entries are skipped, never fatal.
export function zipEntries(buf) {
  const out = [];
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 22 - 65535); i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) return out;
  const count = buf.readUInt16LE(eocd + 10);
  let p = buf.readUInt32LE(eocd + 16);
  for (let n = 0; n < count; n++) {
    if (p + 46 > buf.length || buf.readUInt32LE(p) !== 0x02014b50) break;
    const nameLen = buf.readUInt16LE(p + 28);
    const extraLen = buf.readUInt16LE(p + 30);
    const commentLen = buf.readUInt16LE(p + 32);
    const method = buf.readUInt16LE(p + 10);
    const csize = buf.readUInt32LE(p + 20);
    const lho = buf.readUInt32LE(p + 42);
    const name = buf.toString("utf8", p + 46, p + 46 + nameLen);
    p += 46 + nameLen + extraLen + commentLen;
    if (name.endsWith("/")) continue; // directory entry
    if (lho + 30 > buf.length || buf.readUInt32LE(lho) !== 0x04034b50) continue;
    const lnLen = buf.readUInt16LE(lho + 26);
    const exLen = buf.readUInt16LE(lho + 28);
    const dstart = lho + 30 + lnLen + exLen;
    if (dstart + csize > buf.length) continue;
    const raw = buf.subarray(dstart, dstart + csize);
    try {
      out.push({ name, data: method === 8 ? inflateRawSync(raw) : raw });
    } catch { /* corrupt entry — skip */ }
  }
  return out;
}

// Minimal TAR reader — POSIX ustar + plain GNU. Handles octal and GNU
// base-256 sizes; non-regular entries are skipped by advancing the stream.
export function tarEntries(buf) {
  const out = [];
  let p = 0;
  const sizeOf = (field) => {
    if (field[0] & 0x80) { // GNU base-256 size
      let v = field[0] & 0x7f;
      for (let i = 1; i < 12; i++) v = v * 256 + field[i];
      return v;
    }
    const s = field.toString("latin1").replace(/\0.*$/, "",).trim();
    return parseInt(s, 8) || 0;
  };
  while (p + 512 <= buf.length) {
    const block = buf.subarray(p, p + 512);
    let name = block.toString("latin1", 0, 100).replace(/\0.*$/, "");
    if (!name) break; // zero block = end of archive
    const size = sizeOf(block.subarray(124, 136));
    const type = block[156];
    const prefix = block.toString("latin1", 345, 500).replace(/\0.*$/, "");
    if (prefix && type === 0x30) name = `${prefix}/${name}`; // ustar long path
    const dataStart = p + 512;
    const dataEnd = Math.min(dataStart + size, buf.length);
    if ((type === 0x30 || type === 0) && size > 0) {
      out.push({ name, data: buf.subarray(dataStart, dataEnd) });
    }
    p = dataStart + Math.ceil(size / 512) * 512;
  }
  return out;
}

// Walk a container's entries; hand every scannable entry's text to onFile,
// and recurse into nested containers (up to MAX_ARCHIVE_DEPTH). Returns
// how many files the regexes actually ran over (for filesRead).
function forEachScannable(kind, buf, outerPath, depth, onFile) {
  if (kind === "gz") {
    // a single gzipped file: name minus .gz, decompressed content
    let inner;
    try { inner = gunzipSync(buf); } catch { return 0; }
    const innerName = outerPath.replace(/\.gz$/i, "");
    const innerKind = archiveKind(innerName);
    if (innerKind && depth < MAX_ARCHIVE_DEPTH) {
      return forEachScannable(innerKind, inner, innerName, depth + 1, onFile);
    }
    if (scannable(basename(innerName)) && inner.length <= MAX_FILE_BYTES) {
      onFile(innerName, inner.toString("utf8"));
      return 1;
    }
    return 0;
  }
  let entries;
  try {
    if (kind === "targz") entries = tarEntries(gunzipSync(buf));
    else if (kind === "tar") entries = tarEntries(buf);
    else if (kind === "zip") entries = zipEntries(buf);
  } catch { return 0; } // corrupt archive — skip whole thing
  if (!entries) return 0;
  let count = 0;
  for (const e of entries) {
    const path = `${outerPath}!${e.name}`;
    const innerKind = archiveKind(e.name);
    if (innerKind && depth < MAX_ARCHIVE_DEPTH) {
      count += forEachScannable(innerKind, e.data, path, depth + 1, onFile);
      continue;
    }
    if (e.data.length <= MAX_FILE_BYTES && scannable(e.name)) {
      onFile(path, e.data.toString("utf8"));
      count++;
    }
  }
  return count;
}

function isPlausible(v) {
  return v.length >= 16
    && !PLACEHOLDERS.has(v.toLowerCase())
    && !/^(?:true|false|null|none|undefined|password|secret)$/i.test(v);
}

function envToProvider(name) {
  return ENV_VAR_PROVIDERS[String(name || "").toUpperCase().replace(/[^A-Z0-9_]/g, "_")] || null;
}

export function extractCandidates(text) {
  const src = String(text || "");
  const out = new Map();
  const add = (value, provider, varName) => {
    value = String(value || "").trim();
    if (!isPlausible(value)) return;
    let e = out.get(value);
    if (!e) { e = { value, providers: [], varNames: [], hits: 0 }; out.set(value, e); }
    e.hits += 1;
    if (provider && !e.providers.includes(provider)) e.providers.push(provider);
    if (varName && !e.varNames.includes(varName)) e.varNames.push(varName);
  };
  for (const { re, provider } of KEY_PATTERNS) {
    re.lastIndex = 0;
    let m;
    while ((m = re.exec(src))) add(m[0], provider, null);
  }
  let m;
  ENV_NAME_RE.lastIndex = 0;
  while ((m = ENV_NAME_RE.exec(src))) add(m[2], envToProvider(m[1]), m[1]);
  LABELLED_VALUE_RE.lastIndex = 0;
  while ((m = LABELLED_VALUE_RE.exec(src))) add(m[1], null, null);
  return [...out.values()];
}

function scannable(name) {
  const n = name.toLowerCase();
  if (/^\.(env|bashrc|zshrc|profile|netrc|npmrc|config)$/.test(n)) return true;
  const dot = n.lastIndexOf(".");
  return dot !== -1 && SCAN_EXTENSIONS.has(n.slice(dot + 1));
}

async function walk(root, onFile, state) {
  let entries;
  try { entries = await readdir(root, { withFileTypes: true }); }
  catch { return; } // unreadable — skip silently (system dirs, permission denied)
  for (const ent of entries) {
    if (state.files >= MAX_FILES) return;
    const full = join(root, ent.name);
    if (ent.isDirectory()) {
      if (SKIP_DIRS.has(ent.name)) continue;
      await walk(full, onFile, state);
    } else if (ent.isFile()) {
      const kind = archiveKind(ent.name);
      if (!kind && !scannable(ent.name)) continue;
      try {
        const info = await stat(full);
        if (info.size > (kind ? MAX_ARCHIVE_BYTES : MAX_FILE_BYTES)) continue;
        if (kind) {
          // archives: one read, then every scannable entry inside (and
          // inside archives within it, up to MAX_ARCHIVE_DEPTH)
          state.files += forEachScannable(kind, await readFile(full), full, 0, onFile);
        } else {
          state.files++;
          onFile(full, await readFile(full, "utf8"));
        }
      } catch { /* skip */ }
    }
  }
}

export async function scanRoots(roots) {
  const acc = new Map();
  const state = { files: 0 };
  for (const root of roots) {
    await walk(root, (path, text) => {
      for (const c of extractCandidates(text)) {
        let e = acc.get(c.value);
        if (!e) { e = { ...c, sources: [] }; acc.set(c.value, e); }
        for (const p of c.providers) if (!e.providers.includes(p)) e.providers.push(p);
        for (const n of c.varNames) if (!e.varNames.includes(n)) e.varNames.push(n);
        e.hits += c.hits;
        if (!e.sources.includes(path)) e.sources.push(path);
      }
    }, state);
  }
  return { filesRead: state.files, candidates: [...acc.values()] };
}

async function main() {
  const args = process.argv.slice(2);
  let outPath = null;
  const roots = [];
  let netMode = false;
  let netCidr = null;
  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--out") outPath = args[++i];
    else if (args[i] === "--net") {
      netMode = true;
      const next = args[i + 1];
      if (next && /^\d{1,3}(\.\d{1,3}){3}\/\d{1,2}$/.test(next)) { netCidr = next; i++; }
    } else roots.push(args[i]);
  }
  if (netMode) return netMain(netCidr);
  if (!roots.length) roots.push(homedir());

  const t0 = Date.now();
  for (const root of roots) process.stdout.write(`Scanning ${root.replace(/[\\/]+$/, "") || root} …\n`);
  const { filesRead, candidates } = await scanRoots(roots);

  const result = {
    tool: "trust5-scan",
    version: 1,
    scannedAt: new Date().toISOString(),
    roots,
    filesRead,
    seconds: Math.round((Date.now() - t0) / 100) / 10,
    candidates,
  };
  const out = outPath || "trust5-keys.json";
  await writeFile(out, JSON.stringify(result, null, 2), "utf8");
  console.log(`\nDone: ${filesRead} files, ${candidates.length} unique key candidates.`);
  console.log(`Wrote ${out}. Import it in Trust5: Options → Key Vault → "Import agent file…".`);
  console.log("Keep that file local — it contains real keys. Delete it after importing.");
}

// Only run when executed directly (not when imported by tests).
const thisFile = basename(new URL(import.meta.url).pathname);
const invoked = process.argv[1] ? basename(process.argv[1]) : "";
if (invoked === thisFile) {
  main().catch((e) => { console.error(e); process.exit(1); });
}

// ── v0.9.9: network discovery (--net) ───────────────────────────────────
// "Search my network for IPs and save them, not just folders." The agent
// enumerates the subnets your machine is actually attached to (or a CIDR
// you name), sweeps every address with quick TCP probes on the ports that
// matter, sniffs HTTP banners where it can, and writes trust5-hosts.json
// for the extension to import. Nothing is sent anywhere; the probes are
// plain local TCP connects, same as opening a browser tab to each host.

import { networkInterfaces, hostname } from "node:os";
import net from "node:net";

// Ports worth knowing about on a home/small-office network, with what they
// usually mean. 11434 (Ollama) and 1234 (LM Studio) are the whole point for
// an agent hunting local AI servers.
export const PROBE_PORTS = [
  22, 80, 443, 445, 139, 3306, 3389, 5432, 5900, 6379, 8000, 8080,
  3000, 5000, 1234, 11434, 8188, 9443, 9090,
];
const PORT_LABELS = {
  22: "SSH", 80: "web (HTTP)", 443: "web (HTTPS)", 445: "SMB file share",
  139: "NetBIOS", 3306: "MySQL", 3389: "Remote Desktop", 5432: "PostgreSQL",
  5900: "VNC", 6379: "Redis", 8000: "app server", 8080: "web/proxy",
  3000: "dev server", 5000: "dev server", 1234: "LM Studio (local AI)",
  11434: "Ollama (local AI)", 8188: "ComfyUI", 9443: "Portainer", 9090: "Prometheus",
};

/** Expand a CIDR (v4, /8–/32) to the list of probeable host IPs.
 *  Network and broadcast addresses are kept for /31+/32 pragmatism on tiny
 *  subnets; big subnets are capped so nobody accidentally probes 16M hosts. */
export function expandCidr(cidr, cap = 4096) {
  const m = /^(\d{1,3}(?:\.\d{1,3}){3})\/(\d{1,2})$/.exec(String(cidr).trim());
  if (!m) return [];
  const bits = Number(m[2]);
  if (bits < 0 || bits > 32) return [];
  const base = m[1].split(".").map(Number);
  if (base.some((o) => o > 255)) return [];
  let n = (base[0] << 24) | (base[1] << 16) | (base[2] << 8) | base[3];
  n = n >>> 0;
  const size = 2 ** (32 - bits);
  if (size > cap) return [];
  const count = Math.min(size, cap);
  const out = [];
  for (let i = 0; i < count; i++) {
    const ip = (n + i) >>> 0;
    out.push([(ip >>> 24) & 255, (ip >>> 16) & 255, (ip >>> 8) & 255, ip & 255].join("."));
  }
  return out;
}

/** The /24 subnet of each non-internal IPv4 address this machine holds. */
export function localSubnets(interfaces = networkInterfaces()) {
  const seen = new Set();
  const nets = [];
  for (const list of Object.values(interfaces || {})) {
    for (const ni of list || []) {
      if (ni.family !== "IPv4" || ni.internal) continue;
      const cidr = `${ni.address.split(".").slice(0, 3).join(".")}.0/24`;
      if (!seen.has(cidr)) {
        seen.add(cidr);
        nets.push(cidr);
      }
    }
  }
  return nets;
}

/** One TCP connect probe. Resolves true/false; never throws. */
function probeTcp(ip, port, timeoutMs = 400) {
  return new Promise((resolve) => {
    const s = net.connect({ host: ip, port, noDelay: true });
    const done = (ok) => { s.destroy(); resolve(ok); };
    s.setTimeout(timeoutMs, () => done(false));
    s.once("connect", () => done(true));
    s.once("error", () => done(false));
  });
}

/** Read the first bytes of an HTTP response for a host:port — enough to
 *  recognise "Ollama is running", server headers, NAS admin pages. */
function httpBanner(ip, port, timeoutMs = 900) {
  return new Promise((resolve) => {
    let out = "";
    const s = net.connect({ host: ip, port }, () => {
      s.write(`GET / HTTP/1.0\r\nHost: ${ip}\r\n\r\n`);
    });
    const finish = () => { s.destroy(); resolve(out.slice(0, 240)); };
    const timer = setTimeout(finish, timeoutMs);
    let finished = false;
    const really = () => { if (!finished) { finished = true; clearTimeout(timer); finish(); } };
    s.on("data", (d) => {
      out += d.toString("latin1");
      if (out.length > 240) really();
    });
    s.on("error", () => { finished = true; clearTimeout(timer); resolve(""); });
    s.on("close", () => { finished = true; clearTimeout(timer); resolve(out.slice(0, 240)); });
  });
}

/** What the open ports + banners say this box probably is. */
export function guessHost(ip, ports, banners = {}) {
  const has = (p) => ports.includes(p);
  const anyBanner = Object.values(banners).join(" ").toLowerCase();
  const parts = [];
  if (anyBanner.includes("ollama")) parts.push("Ollama local-AI server");
  if (anyBanner.includes("lm studio")) parts.push("LM Studio local-AI server");
  if (anyBanner.includes("openresty") || anyBanner.includes("nginx")) parts.push("nginx web");
  if (anyBanner.includes("apache")) parts.push("Apache web");
  if (has(11434) && !parts.some((p) => p.includes("Ollama"))) parts.push("Ollama? (port 11434)");
  if (has(1234) && !parts.some((p) => p.includes("LM Studio"))) parts.push("LM Studio? (port 1234)");
  if (has(445) || has(139)) parts.push("file server (SMB)");
  if (has(3389)) parts.push("Windows (RDP)");
  if (has(22)) parts.push("SSH reachable");
  if ((has(80) || has(443) || has(8080)) && !parts.some((p) => p.includes("web"))) parts.push("web service");
  if (has(3306) || has(5432)) parts.push("database server");
  if (has(6379)) parts.push("Redis");
  if (has(8188)) parts.push("ComfyUI (image gen)");
  if (!parts.length) parts.push(ports.length === 1 ? `one service (${PORT_LABELS[ports[0]] || "?"})` : `${ports.length} services`);
  return `${ip}: ${parts.join(", ")}`;
}

/** Sweep one subnet (list of IPs) with bounded concurrency. */
export async function sweepHosts(ips, { ports = PROBE_PORTS, concurrency = 128, banner = true } = {}) {
  const found = [];
  let idx = 0;
  async function worker() {
    while (idx < ips.length) {
      const ip = ips[idx++];
      const open = [];
      for (const p of ports) {
        if (await probeTcp(ip, p)) open.push(p);
      }
      if (!open.length) continue;
      const banners = {};
      if (banner) {
        for (const p of [80, 443, 8080, 8000, 11434, 1234, 3000]) {
          if (open.includes(p)) {
            const b = await httpBanner(ip, p);
            if (b) banners[p] = b;
          }
        }
      }
      found.push({
        ip,
        host: null,
        ports: open,
        labels: open.map((p) => PORT_LABELS[p] || String(p)),
        banners,
        guess: guessHost(ip, open, banners),
        foundAt: new Date().toISOString(),
      });
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, ips.length || 1) }, worker));
  return found;
}

async function netMain(netArg) {
  const cidrs = netArg ? [netArg] : localSubnets();
  if (!cidrs.length) {
    console.log("No IPv4 subnets found — pass one explicitly: node trust5-scan.mjs --net 192.168.1.0/24");
    return;
  }
  const t0 = Date.now();
  const hosts = [];
  for (const cidr of cidrs) {
    const ips = expandCidr(cidr);
    if (!ips.length) {
      console.log(`Skipping ${cidr} — bigger than 4096 addresses; sweep it in /24 chunks.`);
      continue;
    }
    process.stdout.write(`Sweeping ${cidr} (${ips.length} addresses, ${PROBE_PORTS.length} ports)…\n`);
    hosts.push(...(await sweepHosts(ips)));
  }
  // Best-effort reverse-lookups: they're slow and often absent on home nets,
  // so no waiting on stragglers — we only spend 800ms total.
  try {
    const { reverse } = await import("node:dns/promises");
    const names = await Promise.all(
      hosts.slice(0, 40).map(async (h) => {
        try { const r = await reverse(h.ip); return [h.ip, r[0]]; } catch { return null; }
      }),
    );
    for (const [ip, name] of names) if (name) (hosts.find((h) => h.ip === ip) || {}).host = name;
  } catch {}
  const out = {
    tool: "trust5-net",
    version: 1,
    scannedAt: new Date().toISOString(),
    myHostname: hostname(),
    subnets: cidrs,
    hosts,
    seconds: Math.round((Date.now() - t0) / 100) / 10,
  };
  const outPath = "trust5-hosts.json";
  await writeFile(outPath, JSON.stringify(out, null, 2), "utf8");
  console.log(`\nFound ${hosts.length} live host${hosts.length === 1 ? "" : "s"}:`);
  for (const h of hosts) console.log("  " + h.guess + (h.host ? ` (${h.host})` : ""));
  console.log(`\nWrote ${outPath} (${Math.round((Date.now() - t0) / 100) / 10}s).`);
  console.log("Import it in Trust5: Options → Key Vault → \"Import network hosts…\".");
  console.log("Tip: hosts with SSH (22) or SMB (445) can be scanned for keys — mount the");
  console.log("share and run: node trust5-scan.mjs //HOST/share   (or point --out anywhere).");
}
