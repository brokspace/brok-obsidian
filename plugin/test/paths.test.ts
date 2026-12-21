import { describe, expect, it } from 'vitest';
import { placeOf } from '../src/paths';

describe('placeOf (posix)', () => {
  const vault = '/home/me/Vault';

  it('maps an absolute path inside the vault', () => {
    expect(placeOf('/home/me/Vault/Notes/a b.md', '/home/me/Vault', vault, 'posix')).toEqual({
      kind: 'vault',
      path: 'Notes/a b.md',
    });
  });

  it('resolves a relative path against the workspace', () => {
    expect(placeOf('Notes/a.md', '/home/me/Vault', vault, 'posix')).toEqual({ kind: 'vault', path: 'Notes/a.md' });
    expect(placeOf('Vault/Notes/a.md', '/home/me', vault, 'posix')).toEqual({ kind: 'vault', path: 'Notes/a.md' });
  });

  it('keeps code outside the vault outside', () => {
    expect(placeOf('src/main.rs', '/home/me/code', vault, 'posix')).toEqual({
      kind: 'outside',
      absolute: '/home/me/code/src/main.rs',
    });
  });

  it('does not let .. or a sibling folder pass for the vault', () => {
    expect(placeOf('/home/me/Vault/../secret.md', '/x', vault, 'posix').kind).toBe('outside');
    expect(placeOf('/home/me/Vault2/a.md', '/x', vault, 'posix').kind).toBe('outside');
    expect(placeOf('/home/me/Vault', '/x', vault, 'posix').kind).toBe('outside');
  });

  it('is case sensitive on linux, not on macOS', () => {
    expect(placeOf('/home/me/vault/a.md', '/x', vault, 'posix', false).kind).toBe('outside');
    expect(placeOf('/home/me/vault/a.md', '/x', vault, 'posix', true)).toEqual({ kind: 'vault', path: 'a.md' });
  });

  it('allows a folder that starts with two dots', () => {
    expect(placeOf('/home/me/Vault/..notes/a.md', '/x', vault, 'posix')).toEqual({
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

  it('resolves a relative path against the workspace with either slash', () => {
    expect(placeOf('Notes/a.md', 'C:\\Users\\me\\Vault', vault, 'win32')).toEqual({ kind: 'vault', path: 'Notes/a.md' });
    expect(placeOf('src\\main.rs', 'C:\\code', vault, 'win32')).toEqual({ kind: 'outside', absolute: 'C:\\code\\src\\main.rs' });
  });

  it('keeps another drive outside', () => {
    expect(placeOf('D:\\Users\\me\\Vault\\a.md', 'C:\\x', vault, 'win32').kind).toBe('outside');
  });
});
