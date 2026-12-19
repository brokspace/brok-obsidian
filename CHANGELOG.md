# Changelog

All notable changes to this project are documented in this file.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project adheres to
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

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
