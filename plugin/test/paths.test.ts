import { describe, expect, it } from 'vitest';
import { placeOf } from '../src/paths';

describe('placeOf (posix)', () => {
  const vault = '/home/me/Vault';

  it('maps an absolute path inside the vault', () => {
    expect(placeOf('/home/me/Vault/Notes/a b.md', '/home/me/Vault', vault, 'linux')).toEqual({
      kind: 'vault',
      path: 'Notes/a b.md',
    });
  });

  it('resolves a relative path against the workspace', () => {
    expect(placeOf('Notes/a.md', '/home/me/Vault', vault, 'linux')).toEqual({ kind: 'vault', path: 'Notes/a.md' });
    expect(placeOf('Vault/Notes/a.md', '/home/me', vault, 'linux')).toEqual({ kind: 'vault', path: 'Notes/a.md' });
  });

  it('keeps code outside the vault outside', () => {
    expect(placeOf('src/main.rs', '/home/me/code', vault, 'linux')).toEqual({
      kind: 'outside',
      absolute: '/home/me/code/src/main.rs',
    });
  });

  it('does not let .. or a sibling folder pass for the vault', () => {
    expect(placeOf('/home/me/Vault/../secret.md', '/x', vault, 'linux').kind).toBe('outside');
    expect(placeOf('/home/me/Vault2/a.md', '/x', vault, 'linux').kind).toBe('outside');
    expect(placeOf('/home/me/Vault', '/x', vault, 'linux').kind).toBe('outside');
  });

  it('is case sensitive on linux', () => {
    expect(placeOf('/home/me/vault/a.md', '/x', vault, 'linux').kind).toBe('outside');
  });

  it('allows a folder that starts with two dots', () => {
    expect(placeOf('/home/me/Vault/..notes/a.md', '/x', vault, 'linux')).toEqual({
      kind: 'vault',
      path: '..notes/a.md',
    });
  });
});

describe('placeOf (windows)', () => {
  const vault = 'C:\\Users\\me\\Vault';

  it('maps backslashes to vault paths, ignoring case', () => {
    expect(placeOf('c:\\users\\me\\vault\\Notes\\a.md', 'C:\\x', vault, 'win32')).toEqual({
      kind: 'vault',
      path: 'Notes/a.md',
    });
  });

  it('keeps another drive outside', () => {
    expect(placeOf('D:\\Users\\me\\Vault\\a.md', 'C:\\x', vault, 'win32').kind).toBe('outside');
  });
});
