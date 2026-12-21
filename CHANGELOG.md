# Changelog

All notable changes to this project are documented in this file.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project adheres to
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Plugin 0.2.0

Removes the "Shell Execution" behavior alert of the Obsidian plugin store ([#64](https://github.com/brokspace/brok-obsidian/issues/64)). **Needs brok 0.38.0 or newer** (released 2026-12-21, with brokspace/brok#728).

- The plugin no longer starts `brok`: it sends `GET /v1/status` and `POST /v1/search` to brok's opt-in, read-only HTTP endpoint on `127.0.0.1` with Obsidian's `requestUrl` and the workspace's bearer token. The built `main.js` has no `child_process`, `node:os` or `node:path`.
- Settings: **Port** (default 7710, brok's `runtime.http.port`) and **Token** (from `brok daemon token`) replace **brok program** and **Brokspace workspace**; the workspace is the one the running brok serves, which **Check** names. The old settings are dropped from `data.json`.
- Clear messages when the token is missing or refused, when brok does not answer (with the commands to turn the endpoint on and start brok) and when brok is too old.
- Paths of results are mapped to the vault without `node:path`, for Windows and POSIX paths alike.

### Docs

- README and CHANGELOG: brok 0.38.0 is released; the README's minimum brok names 0.38.0 for the plugin ([#73](https://github.com/brokspace/brok-obsidian/issues/73)).
- README: step-by-step usage for the plugin in Obsidian, with the Brokspace VS Code extension, and with the brok CLI (`brok shard install brokspace/brok-obsidian`). The logo uses absolute URLs, so it also shows outside GitHub. Stale "not released yet" notes, the old `cd plugin && npm ci` build and the `v<x.y.z>` plugin tag are corrected in the plugin README and the Obsidian guide ([#63](https://github.com/brokspace/brok-obsidian/issues/63)).

### Plugin 0.1.4

Removes the "Clipboard Access" behavior alert of the Obsidian plugin store ([#64](https://github.com/brokspace/brok-obsidian/issues/64)).

- Choosing a result outside the vault no longer copies its path with `navigator.clipboard`: a small window shows the path, selected, so you can copy it yourself. The built `main.js` has no clipboard reference.
- The "Shell Execution" alert stays: the plugin still starts `brok` with `child_process.execFile` (no shell). brok offers no local HTTP endpoint the plugin could call with `requestUrl` instead; its bus listens on a Unix socket or Windows named pipe only. See #64 for what brok would need.

### Plugin 0.1.3

Fixes from the Obsidian automated plugin review.

- The search modal's `onChooseSuggestion` is synchronous again, as `SuggestModal` declares it: it starts the open-or-copy work with `void`, and that work reports any failure (including a note that fails to open) with a Notice. Fixes "Promise-returning method provided where a void return was expected".
- Removed a redundant type assertion in `paths.ts`.
- Lint: `npm run lint` runs ESLint with Obsidian's official `eslint-plugin-obsidianmd` recommended config and the typescript-eslint type-aware rules `no-misused-promises`, `no-unnecessary-type-assertion` and `no-floating-promises`, with no warnings allowed. CI runs it on every pull request, so the review's warnings are caught before a release.

### Shard 0.1.2

- First shard release for the Shard Hub: the `v0.1.2` tag carries `hub-evidence.yml`, and `shard.json` has `$schema` and `purpose`. No code changes since 0.1.1.

### Shard Hub

- `hub-evidence.yml` records the brok-shard-check (v0.2.0) result for a published version on the Shard Hub: `gh workflow run hub-evidence.yml --ref v<version> -f version=<version>`. `shard-check.yml` runs the same checker on pull requests. `shard.json` declares its `$schema` and a `purpose` for its permissions.

### Plugin 0.1.2

Fixes from the Obsidian automated plugin review.

- Build verification: the repository root is now the plugin's package. Its `package.json` and `package-lock.json` hold the build dependencies (esbuild, TypeScript, obsidian, tslib, vitest), and `npm ci && npm run build` at the root builds `main.js` directly from `plugin/esbuild.config.mjs`, with no nested `npm ci --prefix plugin`, no lifecycle script and no shell commands. `plugin/package.json` and `plugin/package-lock.json` are gone; `npm version` now runs at the root. CI and the release workflow build from the root.
- No `fs`: the plugin no longer checks that the workspace folder exists (brok's own error is reported as a missing workspace) and no longer looks `brok.exe` up on PATH on Windows (the system lookup is used, and a missing program is reported from `execFile`'s `ENOENT`).
- README disclosures: the `child_process.execFile` use (no shell) is described as the plugin's purpose, and the clipboard use names `navigator.clipboard.writeText`.

### Shard 0.1.1

- Shard release `v0.1.1`, the first with GitHub build provenance attestations for every binary (`release.yml@refs/tags/v0.1.1`). No code changes since 0.1.0. `release.yml` now attests each binary (it did not before).

### Changed

- Plugin releases are automatic: when a plugin version bump reaches main, the new `plugin-tag.yml` workflow creates the bare `X.Y.Z` tag (skipped if it already exists) and calls `plugin-release.yml`, which publishes the release with only `main.js`, `manifest.json` and `styles.css`, never as a draft and never as "latest". Re-running it on an existing release removes any other asset. It can also be run by hand with `gh workflow run plugin-release.yml -f tag=X.Y.Z`.

### Plugin 0.1.1

Fixes from the Obsidian community store review.

- Releases: the plugin and the shard no longer share a release. Plugin releases use bare `X.Y.Z` tags and a new `plugin-release.yml` workflow that attaches only `main.js`, `manifest.json` and `styles.css`, with GitHub build provenance attestations, and never marks the release "latest". Shard releases keep `v*` tags and `release.yml` (the Hub and brok-shard-check pin attestations to it), with the binaries and `.sha256` files only. `community-plugins.json` is no longer attached.
- A root `package.json`: `npm ci && npm run build` at the root reproduces the released `main.js`; the plugin release builds with exactly that.
- The language comes from Obsidian's `getLanguage()` instead of `localStorage`; `minAppVersion` is now 1.8.7 (in both `manifest.json` and `versions.json`).
- Settings search: the settings tab implements `getSettingDefinitions()` (Obsidian 1.13+), and keeps `display()` for older versions.
- The control-character check for settings uses a character-code loop instead of a control-character regex; same behavior.
- README: the title is the manifest name, "Brokspace", with a "Disclosures" section (runs the local `brok` with `execFile` and no shell, what it reads, no network, write-only clipboard on a user action, desktop only) and how releases are tagged. The shard docs follow under "The brok-obsidian shard".

### Fixed

- Obsidian plugin, community store guidelines ([brokspace/brok#105](https://github.com/brokspace/brok/issues/105)): the command is now "Search" (Obsidian shows it as "Brokspace: Search"; a command name must not repeat the plugin name), and the settings tab no longer starts with a heading named after the plugin. `manifest.json` and `versions.json` are also kept at the repository root, where the community store reads them; `npm version` updates both copies and CI fails when they differ. The release workflow also runs on a tag without `v` (`0.1.0`), the form the store downloads from.

### Changed

- License: now MIT only (a single `LICENSE` file, `license = "MIT"` in the manifests and in the plugin's `package.json`); no release was published under MIT OR Apache-2.0 ([#33](https://github.com/brokspace/brok-obsidian/issues/33)).
- Dependabot no longer proposes major updates of `typescript` and `@types/node` for the plugin (TypeScript 7 does not build it without a tsconfig migration, and the Node types stay on the Node line the plugin can rely on). Minor and patch updates are unchanged ([#21](https://github.com/brokspace/brok-obsidian/issues/21)).
- The pull request template asks for `Closes #<issue-number>` and for an approved issue (`ready-for-agent`, `ready-for-human`, `help wanted` or `good first issue`) within [SCOPE.md](https://github.com/brokspace/brok/blob/main/SCOPE.md); see [Pull requests start with an issue](https://github.com/brokspace/.github/blob/main/CONTRIBUTING.md#pull-requests-start-with-an-issue).
- CI: the `Issue first` check (`issue / check`, not required) and its report. A pull request from a fork without a linked, approved issue fails the check, gets the `needs-issue` label and one comment; bots, release automation and maintainers are not checked ([brokspace/.github#41](https://github.com/brokspace/.github/issues/41)).
- Code owners: `.github/CODEOWNERS` now lists the `@brokspace/maintainers` team next to `@paulowdev`, with explicit rules for the sensitive paths. Advisory only: no ruleset requires code owner review ([brokspace/brok-obsidian#30](https://github.com/brokspace/brok-obsidian/issues/30)).

### Added

- [An end-user guide](docs/obsidian-guide.md) for Obsidian users: the plugin and the shard, install by BRAT or by hand, pointing brok at a vault, the first search and troubleshooting.
- The release workflow also builds the Obsidian plugin and attaches `manifest.json`, `main.js` and `styles.css` to the release, so BRAT can install it from this repository (brokspace/brok-obsidian#24). The tag must equal `plugin/manifest.json`'s version, and the release is published only when the plugin job passed. A plugin-only repository is proposed in #25.
- An Obsidian plugin in `plugin/` that searches Brokspace from inside a vault: the command "Search Brokspace"
  runs `brok search --json` on this computer (no shell, no network, read only) and opens a result that is a note
  of the vault. Desktop only; settings for the brok program and the workspace are validated; English and
  Brazilian Portuguese. Built and tested in CI. It is not released and not submitted to the community plugin
  store (brokspace/brok#105).

## [0.1.0] - Unreleased

### Added

- Mirrors an Obsidian vault served by the Local REST API plugin into
  `.brokspace/shards-data/brok-obsidian/vault`, read only (`GET` requests over HTTPS verified against the
  plugin's certificate authority), at start, on an interval and on `obsidian:sync`, publishing
  `obsidian:synced` (brokspace/brok#104).
