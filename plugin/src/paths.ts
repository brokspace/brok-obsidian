// Where does a result live? Only a note inside this vault can be opened in
// Obsidian; anything else (code in the workspace, a memory in the home folder)
// is shown and its path can be copied. Plain string work, no Node modules.

export type Place =
  | { kind: 'vault'; path: string }
  | { kind: 'outside'; absolute: string };

export type Flavor = 'posix' | 'win32';

interface Split {
  /** `/`, `C:\` or `\\server\share\` (normalized); empty for a relative path. */
  root: string;
  parts: string[];
}

function split(path: string, flavor: Flavor): Split {
  if (flavor === 'posix') {
    return { root: path.startsWith('/') ? '/' : '', parts: path.split('/').filter((p) => p.length > 0) };
  }
  const unified = path.replace(/\//g, '\\');
  let root = '';
  let rest = unified;
  const drive = /^([a-zA-Z]:)\\/.exec(unified);
  const unc = /^\\\\([^\\]+)\\([^\\]+)(\\|$)/.exec(unified);
  if (drive) {
    root = `${(drive[1] ?? '').toUpperCase()}\\`;
    rest = unified.slice(3);
  } else if (unc) {
    root = `\\\\${unc[1]}\\${unc[2]}\\`;
    rest = unified.slice(unc[0].length);
  } else if (unified.startsWith('\\')) {
    root = '\\';
    rest = unified.slice(1);
  }
  return { root, parts: rest.split('\\').filter((p) => p.length > 0) };
}

/** Removes `.` and `..` lexically; `..` never climbs above the root. */
function clean(parts: string[]): string[] {
  const out: string[] = [];
  for (const part of parts) {
    if (part === '.') continue;
    if (part === '..') out.pop();
    else out.push(part);
  }
  return out;
}

/** The absolute, normalized form of `path`, relative ones taken from `base`. */
export function resolve(path: string, base: string, flavor: Flavor): Split {
  const own = split(path, flavor);
  if (own.root.length > 0 && !(flavor === 'win32' && own.root === '\\')) {
    return { root: own.root, parts: clean(own.parts) };
  }
  const from = split(base, flavor);
  if (flavor === 'win32' && own.root === '\\') return { root: from.root, parts: clean(own.parts) };
  return { root: from.root, parts: clean([...from.parts, ...own.parts]) };
}

function join(split: Split, flavor: Flavor): string {
  return split.root + split.parts.join(flavor === 'win32' ? '\\' : '/');
}

/** Lexical only: whether the file exists in the vault is the vault's answer. */
export function placeOf(
  hitPath: string,
  workspace: string,
  vaultBase: string,
  flavor: Flavor,
  /** Whether file names ignore case (Windows and, by default, macOS). */
  foldCase = flavor === 'win32',
): Place {
  const target = resolve(hitPath, workspace, flavor);
  const absolute = join(target, flavor);
  const vault = resolve(vaultBase, vaultBase, flavor);
  const fold = (value: string) => (foldCase ? value.toLowerCase() : value);
  const sameRoot = fold(target.root) === fold(vault.root);
  const under =
    sameRoot &&
    target.parts.length > vault.parts.length &&
    vault.parts.every((part, i) => fold(part) === fold(target.parts[i] ?? ''));
  if (!under) return { kind: 'outside', absolute };
  return { kind: 'vault', path: target.parts.slice(vault.parts.length).join('/') };
}
