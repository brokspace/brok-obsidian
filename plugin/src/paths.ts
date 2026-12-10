// Where does a result live? Only a note inside this vault can be opened in
// Obsidian; anything else (code in the workspace, a memory in the home folder)
// is shown and its path can be copied.

import * as nodePath from 'node:path';

type PathApi = typeof nodePath.posix;

export type Place =
  | { kind: 'vault'; path: string }
  | { kind: 'outside'; absolute: string };

/** Lexical only: whether the file exists in the vault is the vault's answer. */
export function placeOf(
  hitPath: string,
  workspace: string,
  vaultBase: string,
  platform: NodeJS.Platform = process.platform,
): Place {
  const api: PathApi = platform === 'win32' ? (nodePath.win32 as PathApi) : nodePath.posix;
  const absolute = api.isAbsolute(hitPath) ? api.normalize(hitPath) : api.resolve(workspace, hitPath);
  const fold = (value: string) => (platform === 'win32' || platform === 'darwin' ? value.toLowerCase() : value);
  const base = api.resolve(vaultBase);
  const relative = api.relative(fold(base), fold(absolute));
  const outward = relative === '..' || relative.startsWith(`..${api.sep}`);
  const inside = relative !== '' && !outward && !api.isAbsolute(relative);
  if (!inside) return { kind: 'outside', absolute };
  // `relative` was computed on folded text: take the real spelling from `absolute`.
  const real = absolute.slice(base.length).replace(/^[\\/]+/, '');
  const vaultPath = real.split(/[\\/]+/).join('/');
  if (vaultPath.split('/').some((part) => part === '..' || part === '')) return { kind: 'outside', absolute };
  return { kind: 'vault', path: vaultPath };
}
