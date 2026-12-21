# Brokspace for Obsidian

Search your code, decisions and notes with [Brokspace](https://github.com/brokspace/brok) from inside an
Obsidian vault. The plugin runs `brok search --json` on **this computer** and shows the results; choosing a
result that is a note of the vault opens it.

> Released on bare `X.Y.Z` tags of this repository and submitted to the community plugin store. See the
> [Disclosures](../README.md#disclosures) for what it runs and reads. It lives in the folder `plugin/` of the
> [brok-obsidian](https://github.com/brokspace/brok-obsidian) repository, which also holds a
> [shard](../README.md#the-brok-obsidian-shard-reference) that mirrors a remote vault.

Desktop only (`isDesktopOnly: true`): it starts a program, which mobile Obsidian cannot do.

## What you need

- [brok](https://github.com/brokspace/brok) installed, and a Brokspace workspace (a folder where you ran
  `brok init`). Tested with brok 0.20 and newer.
- To find your **vault notes** as well as your code, let brok read the vault
  ([Obsidian: searching the whole vault](https://github.com/brokspace/brok/blob/staging/docs/obsidian.md#searching-the-whole-vault)):
  `brok config set memory.obsidian.vault <your vault>` and `brok config set memory.obsidian.search vault`.
  The first time brok asks you to run `brok trust` in that workspace.

## Install

### Manually (from source)

```sh
git clone https://github.com/brokspace/brok-obsidian
cd brok-obsidian
npm ci
npm run build
```

The build runs at the repository root and writes `main.js` there; `manifest.json` and `styles.css` are in `plugin/`.

Copy `main.js`, `manifest.json` and `styles.css` into `<your vault>/.obsidian/plugins/brokspace/`, then turn on
**Brokspace** under Settings > Community plugins.

### With BRAT

[BRAT](https://github.com/TfTHacker/obsidian42-brat) installs a plugin from the assets of a GitHub release
(`manifest.json`, `main.js`, `styles.css`), so it does not mind that the plugin lives in `plugin/`. Plugin releases (bare
`X.Y.Z` tags, built by `.github/workflows/plugin-release.yml`) carry only those three files; shard releases use `v*`
tags and do not. In BRAT choose **Add a beta plugin for testing**, enter `brokspace/brok-obsidian` and pick a plugin
version (for example `0.1.4`) rather than "latest", since the newest release may be a shard release. A
repository only for the plugin is proposed in [#25](https://github.com/brokspace/brok-obsidian/issues/25).

## Use it

1. Open the settings of **Brokspace** and check them (below). **Check** runs brok in the workspace and tells you
   what it found.
2. Run the command **Brokspace: Search** from the command palette. It has no default hotkey; bind one under
   Settings > Hotkeys if you like.
3. Type at least two characters and wait a moment: results appear as brok answers. Enter opens a note of the
   vault. Any other result (code in the workspace, a memory kept outside the vault) is listed with its path, and
   Enter shows that path, selected, so you can copy it.

A note found in the vault opens at the top: brok finds a note as a whole, with its front matter removed, so
there is no line to jump to inside it. Other chunks keep their `path:line` in the list.

## Settings

| Setting | Default | |
|---|---|---|
| brok program | `brok` | The command name, looked up on `PATH`, or the **absolute** path of the executable. A relative path with folders is refused: it would run a file from the workspace. On macOS, Obsidian often starts without your shell's `PATH`: use the full path (`/opt/homebrew/bin/brok`). On Windows only `brok.exe` is started (not a `.cmd` shim). |
| Brokspace workspace | the vault folder | An absolute path (or `~/...`) to the folder where `brok init` was run. Leave it empty when the vault itself is the workspace. |
| Results | 10 | 1 to 50. |
| Time limit | 30 s | 5 to 300. A search that takes longer is stopped. |

Invalid values are explained under the field and are not saved. A `data.json` that holds anything invalid
falls back to the defaults one value at a time.

## What it does and does not do

- **Sends nothing anywhere.** The plugin makes no network request and has no analytics. The only thing it
  runs is your `brok`, with `search --json`. (A brok you configured for a remote service is brok's business,
  not the plugin's; `brok search` itself reads the local index.)
- **Reads only.** It never writes to the vault, the workspace or brok's configuration, and it does not run
  `brok ask`, which would call an LLM.
- **No shell.** The program starts with an argument list, so your query cannot be taken for a command. The query
  comes after `--`, so one that starts with `-` is still a query. Output is limited to 8 MiB and the time to your
  setting; a search you no longer want (you kept typing, or closed the window) is stopped, and so are all of them
  when the plugin is turned off.
- **Results are text, not markup.** Names and snippets are shown as plain text, with control, bidirectional and
  invisible characters replaced.
- **Runs away from the workspace.** brok is started from your home folder and told the workspace with `-C`, so a
  file called `brok` in a repository is never found by name. On Windows the plugin looks the name up on `PATH`
  itself, for the same reason.
- **Only notes of this vault open in Obsidian.** The path of a result is mapped to the vault folder; a result
  outside it (or with `..` in it) is never opened.

## Development

At the repository root:

```sh
npm ci
npm run dev        # rebuilds main.js on change
npm run build      # types, then the production bundle
npm run lint       # ESLint with eslint-plugin-obsidianmd, no warnings allowed
npm test
```

`src/brok.ts`, `src/paths.ts`, `src/settings.ts` and `src/sanitize.ts` do not import Obsidian and are covered by
tests (`test/`), including one that starts a stand-in `brok` to check that a hostile query arrives as one
argument. `src/main.ts`, `src/modal.ts` and `src/settings-tab.ts` hold the Obsidian glue.

To publish the plugin: run `npm version <x.y.z>` at the repository root (it updates every `manifest.json` and
`versions.json`) and merge. When the bump reaches main, a bare `X.Y.Z` tag is created and the release workflow
attaches `main.js`, `manifest.json` and `styles.css`. Releases are the maintainers' decision.

The messages are in English and Brazilian Portuguese (`src/i18n.ts`), chosen from Obsidian's language.

## License

Licensed under the [MIT license](../LICENSE).
