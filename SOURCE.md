# Source status

**Current release: Trust5 v0.9.6** — see `docs/BUILD-REPORT-v0.9.6.md`.

This branch holds the release meta-files (manifest, package, build report).
The full source tree (79 files, ~1 MB incl. vendored libs) is published in the
release archive `Trust5-v0.9.6.zip` rather than pushed file-by-file through
the API.

## To mirror the full source here (2 minutes, from a machine with the zip)

```bash
unzip Trust5-v0.9.6.zip -d trust5
 cd trust5
git init && git remote add origin https://github.com/aiagent1510/TRUSTFIVE2.git
git checkout -b full-source
git add -A && git commit -m "Trust5 v0.9.6 full source"
git push -u origin full-source
```

Merge into main when ready. The zip contains README, LICENSE, manifest,
package.json, icons/, src/ (background, common, content, options, sidepanel,
vendored libs), agent/ (whole-disk scanner) and tests/ (106 passing:
`node --test tests/*.test.js`).
