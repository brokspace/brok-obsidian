<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/brokspace/brok-obsidian/main/.github/assets/brokspace-on-dark.svg">
    <img src="https://raw.githubusercontent.com/brokspace/brok-obsidian/main/.github/assets/brokspace.svg" alt="Brokspace" height="44">
  </picture>
</p>

# Brokspace

Search your code, decisions and notes with [Brokspace](https://github.com/brokspace/brok) from inside an
[Obsidian](https://obsidian.md) vault. The plugin runs the `brok` installed on this computer; nothing is sent
anywhere else.

This repository holds two separate pieces, with their own checks and releases:

| Piece | What it does | You need it when |
|---|---|---|
| **Brokspace plugin** (`plugin/`) | Adds the command **Brokspace: Search** to Obsidian. It runs `brok search` on this computer and opens the notes it finds. | You want to search from inside Obsidian. |
| **brok-obsidian shard** (Rust, on the [Shard Hub](https://hub.brokspace.org) as `brokspace/brok-obsidian`) | Mirrors a vault that lives on **another machine** into a read-only folder here, so `brok search`, `brok ask` and your coding agents can use it. | The vault is not synced to this computer. |

More detail: [Obsidian guide](docs/obsidian-guide.md) and [plugin/README.md](plugin/README.md) (settings and
development).

## Before you start: install brok

Every way of using this repository needs [brok](https://github.com/brokspace/brok) 0.20 or newer (0.38.0 or newer for the Obsidian
plugin 0.2.0) and a workspace (a folder where you ran `brok init`).

```sh
# macOS / Linux (Windows: see the brok README for the PowerShell installer)
curl -fsSL https://raw.githubusercontent.com/brokspace/brok/main/scripts/install.sh | sh
# or: brew install brokspace/brok/brok

cd ~/my-workspace
brok init
```

To find your **vault notes** as well as your code, let brok read the vault (skip this to search code only):

```sh
brok config set memory.obsidian.vault ~/Documents/Obsidian/Main
brok config set memory.obsidian.search vault
brok trust                                  # approve the vault once; brok asks for it
brok search "a word from one of your notes" # a note of your vault should appear
```

## 1. Use the plugin inside Obsidian

1. **Install it.** Until the plugin is listed in Obsidian's community store, install it with
   [BRAT](https://github.com/TfTHacker/obsidian42-brat): install and enable **Obsidian42 - BRAT**, run
   **BRAT: Add a beta plugin for testing**, enter `brokspace/brok-obsidian` and pick the newest plugin version
   (a bare `X.Y.Z` such as `0.1.4`, not "latest", which is a shard release). Or download `main.js`,
   `manifest.json` and `styles.css` from a [plugin release](https://github.com/brokspace/brok-obsidian/releases)
   into `<your vault>/.obsidian/plugins/brokspace/`.
2. **Enable it.** Settings > Community plugins: turn off Restricted mode if needed, then turn on **Brokspace**.
3. **Turn on brok's HTTP endpoint** (plugin 0.2.0 and newer need **brok 0.38.0 or newer**,
   [released](https://github.com/brokspace/brok/releases/tag/v0.38.0) on 2026-12-21). In your workspace:

   ```sh
   brok config set runtime.http.enabled true   # 127.0.0.1:7710; runtime.http.port changes the port
   brok start                                  # or `brok restart` if it is already running
   brok daemon token                           # prints the token for the plugin
   ```

4. **Configure it.** Settings > Brokspace:
   - **Token**: paste what `brok daemon token` printed.
   - **Port**: `7710`, unless you set `runtime.http.port`.
   - Press **Check**. It should say that brok is ready in your workspace folder.
5. **Search.** Open the command palette and run **Brokspace: Search** (bind a hotkey under Settings > Hotkeys
   if you like). Type at least two characters and wait a moment.
6. **Open a result.** Enter on a note of the vault opens it. A result outside the vault (code in the workspace,
   for example) shows its path, selected, so you can copy it and open it elsewhere.

Obsidian desktop only (Windows, macOS, Linux): the plugin talks to the brok running on the same computer.
brok must be running (`brok start`) for searches to work; the plugin says so when it is not.

## 2. Use it with the Brokspace VS Code extension

The [Brokspace VS Code extension](https://github.com/brokspace/vscode) and the Obsidian plugin talk to the same
brok and the same workspace, so what you find in one you find in the other.

1. Install the extension (**Brokspace** in the VS Code Marketplace) and open your workspace folder in VS Code.
2. Open the **Integrations** view (command **Brokspace: Show Integrations**):
   - **Obsidian vault** connects a vault on this machine. It writes `memory.obsidian.*` to `brok.yml` for you
     (the same settings as the commands above) and **Check the vault** tells you whether the folder is a vault.
   - **Obsidian on another machine** configures the brok-obsidian shard (section 3) with a form: address,
     certificate and exclusions. It tells you when the shard is not installed.
3. In that folder, turn on the HTTP endpoint and paste `brok daemon token` into the Obsidian plugin (section 1).

Memories you or your coding agents save in VS Code with the `obsidian` scope are notes of your vault, so the
plugin finds and opens them; code results show their path for you to open in VS Code.

## 3. Use it with the brok CLI (the shard)

Only if the vault lives on another machine. If it already syncs to this computer (Obsidian Sync, Syncthing, git,
iCloud), skip the shard and point `memory.obsidian.vault` at that folder.

1. On the machine with the vault, install the community
   [Local REST API](https://github.com/coddingtonbear/obsidian-local-rest-api) plugin and copy its API key.
2. Save its certificate authority, from `<url>/obsidian-local-rest-api.crt`, as `.brokspace/obsidian-ca.crt`
   in your workspace.
3. Put the key in the environment of brok, never in `brok.yml`: `export OBSIDIAN_API_KEY=...`
4. Install the shard from the Shard Hub. brok shows the permissions it asks for (network, `OBSIDIAN_API_KEY`,
   its own data folder) and asks you to approve them:

   ```sh
   brok shard install brokspace/brok-obsidian
   ```

5. Configure it as in [Set it up](#set-it-up) below, then `brok restart`.

What it gives you:

- A read-only copy of the remote vault in `.brokspace/shards-data/brok-obsidian/vault`, refreshed at start,
  every 15 minutes, and on request with `brok bus emit obsidian:sync '{}'`.
- Those notes in `brok search`, `brok ask`, your coding agents (`brok mcp`), the VS Code extension and the
  Obsidian plugin.
- Progress and errors with `brok bus tail 'obsidian:*'`.

The shard adds no new brok commands; it works through brok's event bus.

## Disclosures

- **Starts no program.** Since 0.2.0 the plugin has no `child_process`, `node:os` or `node:path` use; the built
  `main.js` contains none of them. It talks to the brok you already run.
- **Loopback requests only.** With Obsidian's `requestUrl` it sends `GET /v1/status` and `POST /v1/search` to
  `http://127.0.0.1:<port>` (brok's opt-in, read-only HTTP endpoint, brok 0.38.0 or newer), with the token from
  `brok daemon token` as a bearer token. Nothing is sent to any other address, and there is no analytics. (brok is
  a separate program with its own settings.)
- **What it reads.** brok's JSON answers only. The plugin does not use `fs` or read files itself. Notes are opened
  through Obsidian's vault API. brok itself reads the Brokspace workspace and, if you configured it, the vault.
- **The token** is stored in the plugin's data (`data.json`) in this vault. It only lets a program on this
  computer search that workspace; `brok daemon token --rotate` replaces it.
- **No clipboard access.** A result outside the vault is not opened; its path is shown, selected, in a small
  window so you can copy it yourself. The plugin never reads or writes the clipboard.
- **Desktop only** (`isDesktopOnly: true`): brok runs on the same computer as Obsidian.
- Settings are stored with Obsidian's plugin data (`data.json`); no `localStorage`.

## Releases

- **Plugin:** bare `X.Y.Z` tags (for example `0.1.4`), equal to `plugin/manifest.json`'s version. The release has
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

## The brok-obsidian shard (reference)

A [Brokspace](https://github.com/brokspace/brok) shard that mirrors an
[Obsidian](https://obsidian.md) vault on **another machine or device**, through the community
[Local REST API](https://github.com/coddingtonbear/obsidian-local-rest-api) plugin, into a local,
**read-only** copy that `brok search`, `brok ask` and your coding agents can use.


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
   brok shard install brokspace/brok-obsidian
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
