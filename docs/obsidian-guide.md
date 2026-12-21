# Using Brokspace with Obsidian

Two separate pieces. You need the first one for sure, the second only for a vault on another machine.

| Piece | What it does | Needed when |
|---|---|---|
| **Brokspace plugin** (in `plugin/`) | Adds the command "Brokspace: Search" to Obsidian. It runs `brok search` on this computer. | You want to search from inside Obsidian. |
| **brok-obsidian shard** | Copies a vault that lives on another machine into a read-only folder here. | The vault is not synced to this computer. |

Both are released: the plugin on bare `X.Y.Z` tags (install it with BRAT until it is in the community store),
the shard on the [Shard Hub](https://hub.brokspace.org) as `brokspace/brok-obsidian`.

## 1. Requirements

- Obsidian 1.8.7 or newer, on a desktop (Windows, macOS, Linux). Mobile is not supported.
- [brok](https://brokspace.org/docs/getting-started) 0.20 or newer, and a workspace: a folder where you ran `brok init`.
- Only to build from source: Node 24 and git (plugin), Rust 1.89 or newer (shard).

## 2. Point brok at the vault

Skip this section if you only want to search your code.

```sh
cd ~/my-workspace
brok config set memory.obsidian.vault ~/Documents/Obsidian/Main
brok config set memory.obsidian.search vault
brok trust          # approve the vault once; brok asks for it
brok search "a word from one of your notes"
```

If the last command shows a note of your vault, brok is ready. If not, see "Troubleshooting".
Settings in full: [Obsidian: memory and second brain](https://github.com/brokspace/brok/blob/staging/docs/obsidian.md).

## 3. Install the plugin

### With BRAT

BRAT installs from the files attached to a GitHub release.

1. Install **Obsidian42 - BRAT** from Settings > Community plugins > Browse, and turn it on.
2. Command palette > **BRAT: Add a beta plugin for testing**.
3. Enter `brokspace/brok-obsidian`, pick the newest plugin version (a bare `X.Y.Z`, not "latest"), then
   **Add plugin**.
4. Turn on **Brokspace** under Settings > Community plugins.

### Manually (from source)

```sh
git clone https://github.com/brokspace/brok-obsidian
cd brok-obsidian
npm ci
npm run build
```

Copy `main.js` (repository root), `plugin/manifest.json` and `plugin/styles.css` into `<your vault>/.obsidian/plugins/brokspace/` (create the
folder). In Obsidian, turn on **Brokspace** under Settings > Community plugins (turn off Restricted mode first).

## 4. Configure the plugin

Settings > Brokspace:

| Setting | What to enter |
|---|---|
First, in your workspace (brok 0.38.0 or newer):

```sh
brok config set runtime.http.enabled true
brok start            # or `brok restart`
brok daemon token     # copy what it prints
```

| Setting | What to enter |
|---|---|
| Token | What `brok daemon token` printed. |
| Port | `7710`, unless you set `runtime.http.port`. |

Press **Check**. It should say "brok ... is ready in ..." with your workspace folder.

## 5. First search

1. Open the command palette and run **Brokspace: Search**.
2. Type at least two characters and wait a moment.
3. Press Enter on a result. A note of the vault opens. A result outside the vault (code, for example) shows its
   path, and Enter shows the path, selected, so you can copy it.

## 6. A vault on another machine (the shard)

Only if the vault is not synced to this computer (Obsidian Sync, Syncthing, git and iCloud need no shard: use section 2).

1. On the machine with the vault, install the **Local REST API** community plugin and copy its API key.
2. Save its certificate from `<url>/obsidian-local-rest-api.crt` as `.brokspace/obsidian-ca.crt` in your workspace.
3. `export OBSIDIAN_API_KEY=<the key>` in the shell where you start brok. Never put the key in `brok.yml`.
4. `brok shard install brokspace/brok-obsidian` (from the Shard Hub; brok asks you to approve its permissions).
5. Add the settings from the [README](../README.md#set-it-up), then `brok restart`. The copy is made at start and every 15 minutes.
6. Search as in section 5. The shard only reads your vault; it never changes it.

## Troubleshooting

| You see | Do this |
|---|---|
| `brok does not answer on 127.0.0.1:7710` | `brok config set runtime.http.enabled true`, then `brok start` (or `brok restart`) in your workspace. Check the port. |
| `brok refused the token` | Paste `brok daemon token` again (it changes with `--rotate`). |
| `This brok has no HTTP endpoint` | Update brok to 0.38.0 or newer. |
| `brok did not answer with the expected JSON` | Update brok to 0.38.0 or newer. |
| `brok did not answer within N seconds` | Raise the time limit in the settings, or run `brok index` once. |
| Search finds code but no notes | Redo section 2 (`memory.obsidian.search vault`, then `brok trust`). |
| The command is missing | The plugin is off, or the three files are not directly in `.obsidian/plugins/brokspace/`. |
| Notes from the remote vault never appear | `brok bus tail 'obsidian:*'` shows why. Usual causes: a wrong `ca_file` or API key, or the REST plugin is not running. |
| "No results" | `brok search "<same words>"` in a terminal inside the workspace. Same answer: brok has nothing. Different: the running brok serves another workspace (**Check** names it). |

Still stuck? `brok doctor` prints where brok keeps its state; open an issue with its output and the text of the message.
