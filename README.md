<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/assets/brokspace-on-dark.svg">
    <img src=".github/assets/brokspace.svg" alt="Brokspace" height="44">
  </picture>
</p>

# Brokspace

The Brokspace plugin for [Obsidian](https://obsidian.md): search your code, decisions and notes with
[Brokspace](https://github.com/brokspace/brok) from inside a vault, through the `brok` installed on this computer.
Install, settings and build: [plugin/README.md](plugin/README.md). New to Obsidian with Brokspace? Start with the
[Obsidian guide](docs/obsidian-guide.md).

This repository also holds the [brok-obsidian shard](#the-brok-obsidian-shard) (Rust), which mirrors a vault on
another machine. The two are separate and have their own checks and releases.

## Disclosures

- **Runs a local program (`child_process`).** This is the plugin's whole purpose: it is a front end for the local
  brok CLI. It starts the `brok` executable on this computer (the "brok program" setting: a command name looked up
  on PATH by the system, or an absolute path) with `child_process.execFile` only, never `exec` or `spawn` with a
  shell, from the home folder (never the workspace), with a fixed argument list (`brok search --json ...`, and `brok status --json` for "Check brok"). The
  search text is passed as one argument and is never interpreted by a shell.
- **What it reads.** brok's JSON output only. The plugin does not use `fs` or read files itself; a missing
  workspace folder or brok program is reported from brok's error and `execFile`'s `ENOENT`. Notes are opened through Obsidian's vault API. brok itself
  reads the Brokspace workspace and, if you configured it, the vault.
- **No network.** The plugin makes no network request and sends nothing anywhere. (brok is a separate program
  with its own settings.)
- **Clipboard.** Only written, and only when you choose a result outside the vault: its path is copied so you can
  open it elsewhere, with `navigator.clipboard.writeText`. The plugin never reads the clipboard.
- **Desktop only** (`isDesktopOnly: true`): starting a program is not possible on mobile.
- Settings are stored with Obsidian's plugin data (`data.json`); no `localStorage`.

## Releases

- **Plugin:** bare `X.Y.Z` tags (for example `0.1.1`), equal to `plugin/manifest.json`'s version. The release has
  only `main.js`, `manifest.json` and `styles.css`, with GitHub build provenance attestations
  (`gh attestation verify main.js --repo brokspace/brok-obsidian`). It is published (not a draft) and never marked
  "latest". Releasing is automatic: bump with `npm version <x.y.z>` at the repository root; when the bump reaches main,
  `plugin-tag.yml` creates the tag (or does nothing if it exists) and runs `plugin-release.yml`. To redo a release by
  hand: `gh workflow run plugin-release.yml -f tag=X.Y.Z`.
- **Shard:** `v*` tags (for example `v0.2.0`), with the binaries for 5 platforms and `.sha256` files. The Hub and
  brok-shard-check pin attestations to `release.yml@refs/tags/v<version>`, and the installers use
  `releases/latest`, so shard releases keep the `v` prefix and are marked "latest".
- **Reproducible build:** `npm ci && npm run build` at the repository root builds `main.js`, the same file the plugin
  release ships. The root `package.json` and `package-lock.json` are the plugin's own (sources in `plugin/`), so no
  nested install or lifecycle script is needed, and the build uses only node (no shell commands).

## The brok-obsidian shard

A [Brokspace](https://github.com/brokspace/brok) shard that mirrors an
[Obsidian](https://obsidian.md) vault on **another machine or device**, through the community
[Local REST API](https://github.com/coddingtonbear/obsidian-local-rest-api) plugin, into a local,
**read-only** copy that `brok search`, `brok ask` and your coding agents can use.


> **Not released yet.** It is tested against a fake server and has not yet been run against the real plugin.
> If your vault already syncs to this machine (Obsidian Sync, Syncthing, git, iCloud), you do not need it:
> point `memory.obsidian.vault` at that folder.

### Set it up

You need brok 0.9 or newer (for `memory.obsidian.read_only`) and the plugin enabled in Obsidian.

1. Save the plugin's certificate authority into the workspace (from the machine running Obsidian,
   `<url>/obsidian-local-rest-api.crt`) as `.brokspace/obsidian-ca.crt`. Check that you got it from your own
   Obsidian: whoever you trust here receives your API key.
2. Put the API key (Obsidian > Settings > Local REST API) in the environment of `brok run`:
   `export OBSIDIAN_API_KEY=...`. Never write it in `brok.yml`.
3. Install and configure:

   ```sh
   brok shard install https://github.com/brokspace/brok-obsidian
   ```

   ```yaml
   shards:
     brok-obsidian:
       enabled: true
       settings:
         url: https://127.0.0.1:27124
         ca_file: .brokspace/obsidian-ca.crt
         exclude: [Private, "*.excalidraw.md"]
   memory:
     obsidian:
       vault: .brokspace/shards-data/brok-obsidian/vault
       search: vault
       read_only: true
   ```

4. `brok restart`. The vault is mirrored at start, every 15 minutes, and when you ask:
   `brok bus emit obsidian:sync '{}'`. Follow it with `brok bus tail 'obsidian:*'`.

#### A vault on another machine

The plugin's certificate is only valid for `127.0.0.1`, `localhost`, its binding host and the extra names you
add in its settings. Prefer a private tunnel over opening the plugin to a network, for example
`ssh -L 27124:127.0.0.1:27124 you@desktop` and keep `url: https://127.0.0.1:27124`.

### Settings

| Setting | Default | Description |
|---|---|---|
| `url` | `https://127.0.0.1:27124` | Host and port of the plugin. HTTPS only. |
| `ca_file` | required | The plugin's certificate authority, relative to the workspace or absolute. |
| `exclude` | `[]` | Folders, notes or globs never downloaded. A name without `/` matches at any depth. |
| `interval_secs` | `900` | Seconds between syncs (at least 60); `0` syncs only at start and on request. |
| `timeout_secs` | `20` | Per request. |
| `max_notes` | `20000` | |
| `max_note_bytes` | `524288` | Larger notes are skipped. |
| `max_total_bytes` | `67108864` | |
| `max_depth` | `16` | Folder depth. |

### What it does and does not do

- **Only reads.** The shard sends nothing but `GET` requests, although the API key could change or delete
  notes. It never writes to your vault.
- **Trusts one certificate.** Only your `ca_file`; there is no option to skip verification. No redirects, no
  proxy, requests only to `url`.
- **Keeps the key out of sight.** It is read from `OBSIDIAN_API_KEY` and never written or logged. Logs and
  events hold counts, not note names or contents.
- **Copies only Markdown notes**, never hidden folders such as `.obsidian/`, and refuses file names that could
  leave the mirror or that some system cannot store.
- **Keeps the last good copy** when the plugin is offline or refuses the key, and removes notes only after a
  complete walk of the vault.
- **Every sync asks for every note.** A server that answers "not modified" saves the transfer; otherwise the
  note is downloaded and written only if it changed. Raise `interval_secs` for very large vaults.
- The copy is your notes in plain text under `.brokspace/`. Use `exclude` for what must not be there.

Brokspace's shard sandbox is advisory: these limits are enforced by this shard's code and tests. The design and
threat model are in [brok's ADR 0016](https://github.com/brokspace/brok/blob/staging/docs/adr/0016-remote-obsidian-vaults-by-mirroring.md).

### Learn from this shard

Writing your own shard? Start with [Write your first shard](https://github.com/brokspace/brok/blob/staging/docs/shard-tutorial.md);
this one shows how to connect to a service outside the machine:

| You want to | Look at |
|---|---|
| Declare network and environment permissions, and a folder you write to | `shard.json` |
| Validate settings and refuse unsafe ones | `src/settings.rs` |
| Call a service with a key that is never logged, trusting one certificate | `src/client.rs` |
| Treat names from a server as hostile input | `src/names.rs` |
| Run on a timer and on your own event | `src/main.rs`, `src/payload.rs` |
| Keep local data correct when a run fails half way | `src/mirror.rs` |
| Test against a fake server | `src/tests.rs` |

### Development

```sh
cargo test
cargo clippy --all-targets -- -D warnings
cargo fmt --check
```

### License

Licensed under the [MIT license](LICENSE). Unless you explicitly state otherwise, any contribution
intentionally submitted for inclusion in this repository by you shall be licensed under the MIT license, without
any additional terms or conditions.
