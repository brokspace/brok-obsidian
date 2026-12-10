import * as nodePath from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  DEFAULT_SETTINGS,
  LIMIT_RANGE,
  brokPathProblem,
  expandHome,
  normalizeSettings,
  wholeNumberProblem,
  workspaceProblem,
} from '../src/settings';

describe('brokPathProblem', () => {
  it('accepts a command name and an absolute path', () => {
    expect(brokPathProblem('brok')).toBeNull();
    expect(brokPathProblem('/usr/local/bin/brok')).toBeNull();
    expect(brokPathProblem('C:\\Tools\\brok.exe', nodePath.win32)).toBeNull();
  });

  it('refuses empty, relative with folders and control characters', () => {
    expect(brokPathProblem('  ')?.key).toBe('problem.brokPathEmpty');
    expect(brokPathProblem('./brok')?.key).toBe('problem.brokPathRelative');
    expect(brokPathProblem('tools/brok')?.key).toBe('problem.brokPathRelative');
    expect(brokPathProblem('..\\brok.exe', nodePath.win32)?.key).toBe('problem.brokPathRelative');
    expect(brokPathProblem('brok\nrm')?.key).toBe('problem.brokPathChars');
    expect(brokPathProblem(`brok${String.fromCharCode(0)}`)?.key).toBe('problem.brokPathChars');
  });
});

describe('workspaceProblem', () => {
  it('accepts empty, absolute and home paths', () => {
    expect(workspaceProblem('')).toBeNull();
    expect(workspaceProblem('/home/me/work')).toBeNull();
    expect(workspaceProblem('~')).toBeNull();
    expect(workspaceProblem('~/work')).toBeNull();
  });

  it('refuses a relative path', () => {
    expect(workspaceProblem('work')?.key).toBe('problem.workspaceRelative');
    expect(workspaceProblem('../work')?.key).toBe('problem.workspaceRelative');
  });
});

describe('wholeNumberProblem', () => {
  it('checks the range and the digits', () => {
    expect(wholeNumberProblem('10', LIMIT_RANGE)).toBeNull();
    expect(wholeNumberProblem('0', LIMIT_RANGE)).not.toBeNull();
    expect(wholeNumberProblem('51', LIMIT_RANGE)).not.toBeNull();
    expect(wholeNumberProblem('1e1', LIMIT_RANGE)).not.toBeNull();
    expect(wholeNumberProblem('-3', LIMIT_RANGE)).not.toBeNull();
    expect(wholeNumberProblem('', LIMIT_RANGE)).not.toBeNull();
  });
});

describe('normalizeSettings', () => {
  it('gives the defaults for nothing or nonsense', () => {
    expect(normalizeSettings(null)).toEqual(DEFAULT_SETTINGS);
    expect(normalizeSettings('x')).toEqual(DEFAULT_SETTINGS);
    expect(normalizeSettings({ brokPath: 5, limit: 'many', timeoutSecs: 1e9 })).toEqual(DEFAULT_SETTINGS);
  });

  it('keeps valid values and drops invalid ones one by one', () => {
    const out = normalizeSettings({ brokPath: '/opt/brok', workspace: 'relative', limit: 20, timeoutSecs: 60 });
    expect(out).toEqual({ brokPath: '/opt/brok', workspace: '', limit: 20, timeoutSecs: 60 });
  });

  it('does not accept a relative program from a synced data.json', () => {
    expect(normalizeSettings({ brokPath: './evil' }).brokPath).toBe('brok');
  });
});

describe('expandHome', () => {
  it('expands only a leading tilde', () => {
    expect(expandHome('~', '/home/me')).toBe('/home/me');
    expect(expandHome('~/work', '/home/me')).toBe(nodePath.join('/home/me', 'work'));
    expect(expandHome('/a/~/b', '/home/me')).toBe('/a/~/b');
  });
});
