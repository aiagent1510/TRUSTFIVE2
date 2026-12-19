// Trust5 Update Manager — the shared logic behind self-updating.
//
// The shape of an update, wherever it came from:
//   { source, version, channel, zipUrl, sha256, sizeBytes, notes, publishedAt, releaseUrl }
//
// Two read-only feeds, tried in order:
//   1. the repo's GitHub releases (asset `digest` carries the sha256)
//   2. update-feed.json in the repo — published by the push script, so a
//      release exists as soon as the code lands even when nobody clicked
//      "create release" on GitHub.
// Channels: "stable" (non-prereleases only) and "beta" (first release,
// prereleases included). Version comparison is dotted-numeric with a
// prerelease rule: 1.0.0-rc1 sorts BEFORE 1.0.0.
//
// Pure functions only take arguments, so node can test all of it; the
// fetcher takes a fetch implementation for the same reason.

export const UPDATE_REPO = "aiagent1510/TRUSTFIVE2";
export const UPDATE_CHANNEL_KEY = "trust5.updateChannel.v1"; // "stable" | "beta"
export const UPDATE_HISTORY_KEY = "trust5.updateHistory.v1"; // [{at, version, channel, result}]
export const LAST_UPDATE_CHECK_KEY = "trust5.lastUpdateCheck.v1";
export const LAST_SEEN_VERSION_KEY = "trust5.lastSeenVersion.v1";
export const UPDATE_ALARM = "trust5.updatecheck.v1";
export const UPDATE_CHECK_PERIOD_MIN = 720; // daily
export const UPDATE_DOWNLOADS_DIR = "Trust5 Updates";
export const UPDATE_HISTORY_MAX = 12;

export function releasesFeedUrl(repo = UPDATE_REPO) {
  return `https://api.github.com/repos/${repo}/releases?per_page=10`;
}

export function feedFileUrl(repo = UPDATE_REPO, branch = "main") {
  return `https://raw.githubusercontent.com/${repo}/${branch}/update-feed.json`;
}

/** "1.10.0-rc1" → {major:1, minor:10, patch:0, prerelease:true} */
export function parseVersion(v) {
  const [nums, pre] = String(v || "").trim().replace(/^v/i, "").split("-");
  const parts = String(nums || "0.0.0").split(".").map((n) => parseInt(n, 10) || 0);
  return { major: parts[0] || 0, minor: parts[1] || 0, patch: parts[2] || 0, prerelease: !!pre };
}

/** Is `remote` strictly newer than `local`? Same version + prerelease = no. */
export function isNewer(remote, local) {
  const a = parseVersion(remote);
  const b = parseVersion(local);
  for (const key of ["major", "minor", "patch"]) {
    if (a[key] !== b[key]) return a[key] > b[key];
  }
  if (a.prerelease === b.prerelease) return false;
  // Equal numbers: only a FINAL beats a prerelease; a prerelease never
  // beats anything at the same numbers.
  return !a.prerelease && b.prerelease;
}

/** The release a channel should look at. Stable skips prereleases and drafts. */
export function pickRelease(releases, channel = "stable") {
  const list = Array.isArray(releases) ? releases.filter((r) => r && !r.draft) : [];
  if (!list.length) return null;
  if (channel === "beta") return list[0];
  return list.find((r) => !r.prerelease) || null;
}

/** The .zip asset of a GitHub release (there may be other files). */
export function zipAsset(release) {
  if (!release || !Array.isArray(release.assets)) return null;
  return release.assets.find((a) => /\.zip$/i.test(a.name || "")) || null;
}

/** GitHub release JSON → the shared update shape. */
export function releaseFromGithub(release) {
  if (!release) return null;
  const asset = zipAsset(release);
  return {
    source: "github-release",
    version: String(release.tag_name || "").replace(/^v/i, ""),
    channel: release.prerelease ? "beta" : "stable",
    zipUrl: asset ? asset.browser_download_url || "" : "",
    sha256: String((asset && asset.digest) || "").replace(/^sha256:/i, "").toLowerCase(),
    sizeBytes: (asset && asset.size) || 0,
    notes: String(release.body || ""),
    publishedAt: release.published_at || "",
    releaseUrl: release.html_url || "",
  };
}

/** update-feed.json body → the shared update shape (or null if not ours). */
export function parseFeedFile(text) {
  let data;
  try { data = JSON.parse(String(text)); } catch { return null; }
  if (!data || data.tool !== "trust5-update-feed" || !data.version) return null;
  const zip = data.zip || {};
  return {
    source: "update-feed.json",
    version: String(data.version),
    channel: data.channel === "beta" ? "beta" : "stable",
    zipUrl: String(zip.url || ""),
    sha256: String(zip.sha256 || "").toLowerCase(),
    sizeBytes: Number(zip.sizeBytes) || 0,
    notes: String(data.notes || ""),
    publishedAt: data.publishedAt || "",
    releaseUrl: String(data.url || ""),
  };
}

/**
 * The one call: what's the latest for this channel? Tries the GitHub
 * releases feed, then the repo's update-feed.json. `fetchImpl` is injected
 * so tests can fake both feeds. Returns { release } (release may be null
 * when the feeds are reachable but empty) or { error } when nothing could
 * be read.
 */
export async function fetchLatestUpdate(fetchImpl, channel = "stable", repo = UPDATE_REPO) {
  const F = fetchImpl || (typeof fetch === "function" ? fetch : null);
  if (!F) return { error: "no-fetch" };
  try {
    const res = await F(releasesFeedUrl(repo), { headers: { Accept: "application/vnd.github+json" } });
    if (res.ok) {
      const list = await res.json();
      const rel = pickRelease(list, channel);
      if (rel) return { release: releaseFromGithub(rel) };
    }
  } catch { /* fall through to the file feed */ }
  try {
    const res = await F(feedFileUrl(repo));
    if (res.ok) {
      const feed = parseFeedFile(await res.text());
      if (feed && (channel !== "stable" || feed.channel !== "beta")) return { release: feed };
    }
  } catch { /* unreachable — reported below */ }
  return { error: "feed-unreachable" };
}

/** SHA-256 of bytes (ArrayBuffer / TypedArray) as lowercase hex, "" if no WebCrypto. */
export async function sha256Hex(bytes) {
  const subtle = (typeof crypto !== "undefined" && crypto.subtle) || null;
  if (!subtle) return "";
  const data = bytes instanceof ArrayBuffer ? bytes : bytes.buffer || bytes;
  const digest = await subtle.digest("SHA-256", data);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** Prepend a history entry, capped, newest first. */
export function pushUpdateHistory(list, entry) {
  const arr = Array.isArray(list) ? [...list] : [];
  arr.unshift({ at: new Date().toISOString(), ...entry });
  return arr.slice(0, UPDATE_HISTORY_MAX);
}

/** Where the verified zip lands: Downloads/Trust5 Updates/Trust5-v1.0.0.zip */
export function updateDownloadPath(version) {
  return `${UPDATE_DOWNLOADS_DIR}/Trust5-v${String(version).replace(/^v/i, "")}.zip`;
}

/**
 * The full verify-then-download step, as used by the options page:
 * fetch the zip bytes, check the SHA-256 the feed promised, then hand the
 * verified blob to chrome.downloads. Falls back to a plain URL download
 * (clearly marked unverified) when the bytes can't be fetched or checked.
 * Returns { path, verified, bytes } — or { error }.
 */
export async function downloadVerifiedUpdate(release, deps) {
  const { fetchImpl, downloadsImpl } = deps || {};
  const F = fetchImpl || (typeof fetch === "function" ? fetch : null);
  const dl = downloadsImpl || (typeof chrome !== "undefined" && chrome.downloads);
  const path = updateDownloadPath(release.version);
  if (!dl) return { error: "no-downloads-api" };
  if (!F || !release.zipUrl) return { error: "no-zip-url" };
  let bytes = null;
  let verified = false;
  try {
    const res = await F(release.zipUrl);
    if (res.ok) {
      bytes = await res.arrayBuffer();
      const hex = await sha256Hex(bytes);
      if (release.sha256 && hex === release.sha256) verified = true;
    }
  } catch { /* bytes didn't arrive — unverified route below */ }
  if (verified) {
    const blob = new Blob([bytes], { type: "application/zip" });
    const url = URL.createObjectURL(blob);
    await dl.download({ url, filename: path, conflictAction: "uniquify", saveAs: false });
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
    return { path, verified: true, bytes: bytes.byteLength };
  }
  // Couldn't fetch or couldn't verify: download straight from the source
  // URL (still conflictAction-uniquified) and say so loudly.
  await dl.download({ url: release.zipUrl, filename: path, conflictAction: "uniquify", saveAs: false });
  return { path, verified: false, bytes: release.sizeBytes || 0 };
}
