# AGENTS.md

Operating guide for coding agents and contributors working in `brokspace/brok-obsidian`: a shard that mirrors a remote Obsidian vault, read only. Design and threat model: brok's ADR 0016. Keep its rules: only `GET`, HTTPS verified against the configured authority, the key never written or logged, every server name validated before it touches the disk.

## Layout

```text
src/
  main.rs      bus wiring: sync at start, on a timer and on obsidian:sync
  settings.rs  settings and the accepted URL
  client.rs    the only HTTP code (GET only)
  mirror.rs    one sync: walk, write, prune
  names.rs     validation of names from the server
  payload.rs   obsidian:sync and obsidian:synced
  tests.rs     contract tests against a fake HTTPS plugin
shard.json     manifest: permissions, build
plugin/        the Obsidian plugin (TypeScript, its own package.json, manifest.json and tests); unrelated to the shard code
```

The plugin in `plugin/` calls the local brok's read-only HTTP endpoint on `127.0.0.1` with `requestUrl` (brok 0.38.0+, ADR 0050 in brok) and starts no program. Check it with `cd plugin && npm ci && npm run build && npm test`. `npm ci && npm run build` at the root reproduces the released `main.js`. Keep its rules: no `child_process`, `node:os` or `node:path` (the built `main.js` must not contain `child_process`), requests to `127.0.0.1` only, no `eval`, no remote code, no `localStorage` (plugin data only), no clipboard reads, the vault API instead of `fs` where possible, results shown as text only, `isDesktopOnly: true`. Update the README's "Disclosures" when any of that changes.

Releases: the plugin and the shard have separate tag series. Plugin: bare `X.Y.Z` tags equal to `plugin/manifest.json`'s version. Do not push the tag by hand: bump with `npm version <x.y.z>` in `plugin/` (updates both manifest/versions copies) and merge; when the bump reaches main, `.github/workflows/plugin-tag.yml` creates the tag (skipped if it exists) and calls `.github/workflows/plugin-release.yml`, which attaches only `main.js`, `manifest.json` and `styles.css` with build provenance attestations, and never marks the release "latest". Shard: `v*` tags, `.github/workflows/release.yml`; do not rename that file or drop the `v` prefix, because the Hub and brok-shard-check pin attestations to `release.yml@refs/tags/v<version>` and the installers read `releases/latest`. After a shard version is published on the Shard Hub, run `gh workflow run hub-evidence.yml --ref v<version> -f version=<version>` (brok-shard-check v0.2.0). Never attach `community-plugins.json` or other files to a plugin release.

## Build and test

```sh
cargo test
cargo clippy --all-targets -- -D warnings
cargo fmt --check
brok shard install .   # install into the current Brokspace workspace for a real run
brok run -v            # in another terminal: brok bus tail 'todo:*'
```

The shard depends on `brok-sdk` from crates.io. For polyrepo development of Brokspace itself, check out [brok-sdk](https://github.com/brokspace/brok-sdk) next to this repository and run `brok/scripts/bootstrap.sh`.

## Conventions

- Shards log to stderr; `brok run` prefixes each line with the shard name.
- Request only the capabilities the shard needs in `shard.json`; the user sees them at install time.
- Exit promptly on `system:shutdown` and when the inbox closes.
- Keep logic in pure, unit-tested functions; `main.rs` only wires the bus.
- Commit messages and PR titles follow Conventional Commits.
- No em-dashes in prose.

## Git workflow

Every change reaches `main` through `staging`, the default branch:

```text
your branch --PR, squash--> staging --release PR, merge commit--> main --> tag
```

1. Branch from staging: `git fetch origin && git switch -c <type>/<topic> origin/staging` (for example `feat/kotlin-chunker`, `fix/empty-config`).
2. Commit in small steps with Conventional Commits. End every commit message with a `Co-Authored-By:` trailer naming the agent, for example `Co-Authored-By: Claude <noreply@anthropic.com>`: the PR gets the `ai-agent` label from it.
3. Before pushing, run the fmt, clippy and test commands from "Build and test" above.
4. Push, open the PR against staging with the template filled in, and turn on auto-merge:

   ```sh
   git push -u origin HEAD
   gh pr create --base staging --fill
   gh pr merge --auto --squash
   ```

   The PR merges itself once `ubuntu-latest`, `macos-latest`, `windows-latest` and `policy / title` pass and review conversations are resolved. No approval is needed.
5. A check failed? Read it (`gh pr checks --watch`, `gh run view --log-failed`), fix it on the same branch and push; auto-merge stays on. Cannot fix it? Say what you tried in a PR comment and stop. Never weaken or skip a check to get green.

Never push to `staging` or `main` (both reject it), force-push a branch someone else pushed to, open or merge PRs into `main`, or merge with `--admin`. The release PR into `main` is opened by the Promote workflow and merged by a maintainer.

Do not commit a `Cargo.lock` change that only adds `[[patch.unused]]`: it comes from the local `../.cargo/config.toml` patch, and CI rejects it. Restore the file (`git restore Cargo.lock`) before committing.

## Agent skills configuration

- **Issue tracker**: GitHub Issues on [brokspace/brok-obsidian](https://github.com/brokspace/brok-obsidian/issues) via `gh`. See [docs/agents/issue-tracker.md](docs/agents/issue-tracker.md).
- **Triage labels**: [docs/agents/triage-labels.md](docs/agents/triage-labels.md). Issues are judged against [brok's SCOPE.md](https://github.com/brokspace/brok/blob/main/SCOPE.md).
- **Domain docs**: the shared glossary is [brok's GLOSSARY.md](https://github.com/brokspace/brok/blob/main/GLOSSARY.md). The `write-shard` built-in skill (`brok skill show write-shard`) teaches agents how to build shards.
