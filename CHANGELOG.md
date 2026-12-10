# Changelog

All notable changes to this project are documented in this file.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project adheres to
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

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
