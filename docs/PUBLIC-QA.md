# Public Alpha mechanical QA

Read-only final readback of the current shared worktree on 2026-12-07. No tests were repeated. Build, npm audit, unit tests, archive validation, and browser outcomes below are the main session's reported evidence. All reported software validation has completed successfully.

## Findings

### Informational — deliberate fixed release-file allowlist

`gp50-song-studio/scripts/source-archive.mjs:14-16, 54-70` supplements tracked files with four named, reviewed release paths. This is intentional and bounded: it does not discover arbitrary untracked contents, preserves the no-index-mutation workflow, and each selected entry still goes through path validation and `lstat` checks that reject symlinks and non-regular files. The regression test explicitly includes one allowlisted untracked file while excluding an arbitrary untracked secret and AppleDouble file (`gp50-song-studio/tests/source-archive.test.ts:26-49`). Given the separate secret scan, this is an accepted design, not a material packaging defect. No staging/index change is warranted solely for packaging.

Main-session final artifact evidence reports 159 regular entries (158 source files plus manifest), complete manifest coverage, neutral headers for every entry, exact working-tree byte matches, and deterministic export. The unpacked archive passed a full no-Git `npm ci` and build. The release checklist records the completed software, audit, archive, and browser checks; physical hardware validation and remote publication gates remain open.

## Checks with no actionable issue found

- Scanned local Markdown links in the root/app READMEs, CONTRIBUTING, CHANGELOG, SECURITY, NOTICE, and release-review documents. No broken targets remain. Intentional served `source.tar.gz` links were excluded from broken-link judgment. The standalone app README now uses canonical repository URLs for root-level contribution, license, notice, security, release, and screenshot references; repository-local links remain local.
- Security's delivered report confirms Gitleaks 8.28.0 and 8.30.1 each returned zero findings on configured history and snapshot scans, with all four positive controls detected by both versions. It also documents 137 unconfigured model-key false positives verified against the model catalog and exact-path/rule/value exceptions. No newly introduced personal filesystem paths or apparent credential values were found in the reviewed docs, scripts, tests, or workflow.
- `.github/workflows/song-studio.yml:37-41` gates production verification to a `push` on `refs/heads/main` and the explicit `GP50_PRODUCTION_GATE == 'true'` variable. The production URL is passed as a variable; fork PRs do not satisfy the event/ref condition. Ordinary software and secret-scan jobs remain active for PRs/forks. No fork-triggered production-gate defect found.
- The production gate validates a plain HTTPS origin and exact 40-character `GITHUB_SHA` before verification, then checks the exact deployed SHA and invokes fresh production browser checks (`gp50-song-studio/scripts/production-gate.mjs:3-19`). No issue found in the inspected guard.
- Archive code derives entries from `git ls-files` plus the four explicit release-file exceptions, checks each path with `lstat` to reject symlinks/non-regular entries, filters to its explicit scope, rejects `.env`/AppleDouble and generated paths, and writes normalized USTAR owner/group fields as zero (`gp50-song-studio/scripts/source-archive.mjs:12-21, 23-47, 54-72`). Regression coverage checks an allowed release file, exclusion of arbitrary untracked files, neutral headers, link/traversal rejection, and synthetic no-Git rebuild parity. Main-session evidence confirms final archive completeness and metadata.
- Main-session reports `npm ci` on Node 24.12, build PASS, 454 tests PASS, npm audit 0 findings, and Chromium/WebKit V3, cloud, BLE, collection, and all four browser batch scenarios PASS. Batch coverage includes 2 presets at 00, 5 at 50, 10 at 90, and 5 presets with failure at item 3; observed runs covered 58, 145, and 290 frames, and the injected failure stopped after two commits. The unpacked no-Git archive passed full `npm ci` and build; its deterministic source export produced 159 neutral regular entries.
- No unfinished “parallel vorbereitet” wording found.

## Scope note

This is a point-in-time read of a shared, actively changing worktree. Remaining external gates are the uninspected GitHub artifacts and exhaustive historical logs, verification of repository branch protection and private vulnerability reporting, review/approval of personal addresses and paths exposed by existing Git history, and the fresh CI run on the eventual publication commit. Hardware writing, readback, restore, and sound validation on GP-50/iPhone/Bluefy remain explicitly open; passing software/browser checks do not close them. No remote write, repository setting change, release, or publication was performed.
