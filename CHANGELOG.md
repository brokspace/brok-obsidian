# Changelog

All notable changes to this project are documented in this file.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project adheres to
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Changed

- The pull request template asks for `Closes #<issue-number>` and for an approved issue (`ready-for-agent`, `ready-for-human`, `help wanted` or `good first issue`) within [SCOPE.md](https://github.com/brokspace/brok/blob/main/SCOPE.md); see [Pull requests start with an issue](https://github.com/brokspace/.github/blob/main/CONTRIBUTING.md#pull-requests-start-with-an-issue).
- CI: the `Issue first` check (`issue / check`, not required) and its report. A pull request from a fork without a linked, approved issue fails the check, gets the `needs-issue` label and one comment; bots, release automation and maintainers are not checked ([brokspace/.github#41](https://github.com/brokspace/.github/issues/41)).

### Added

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
