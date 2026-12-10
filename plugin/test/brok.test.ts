import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import * as nodePath from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  BrokError,
  type Environment,
  type ExecFile,
  MAX_QUERY,
  parseHits,
  probe,
  resolveProgram,
  search,
  searchArguments,
  systemEnvironment,
  validQuery,
} from '../src/brok';
import { DEFAULT_SETTINGS } from '../src/settings';

const settings = { ...DEFAULT_SETTINGS, brokPath: '/opt/brok', limit: 7, timeoutSecs: 9 };

function fakeEnv(execFile: ExecFile, extra: Partial<Environment> = {}): Environment {
  return {
    execFile,
    env: { PATH: '/usr/bin' },
    platform: 'linux',
    home: '/home/me',
    isDirectory: () => true,
    isFile: () => false,
    ...extra,
  };
}

const document = JSON.stringify({
  hits: [
    { path: 'Notes/a.md', start_line: 3, end_line: 9, kind: 'doc', symbol: '', score: 0.8, content: 'hello', partition: 'memory' },
    { path: '', start_line: 1 },
    'junk',
    { path: 'b.rs', start_line: 0, end_line: -4, content: 5 },
  ],
});

describe('parseHits', () => {
  it('reads hits and drops what is not one', () => {
    const hits = parseHits(document);
    expect(hits).toHaveLength(2);
    expect(hits[0]).toMatchObject({ path: 'Notes/a.md', startLine: 3, endLine: 9, partition: 'memory', content: 'hello' });
    expect(hits[1]).toMatchObject({ path: 'b.rs', startLine: 1, endLine: 1, content: '' });
  });

  it('refuses output that is not the documented document', () => {
    for (const bad of ['', 'not json', '[]', '{}', '{"hits":3}', 'null']) {
      expect(() => parseHits(bad), bad).toThrow(BrokError);
    }
  });
});

describe('validQuery', () => {
  it('needs two characters and caps the length', () => {
    expect(validQuery(' a ')).toBeNull();
    expect(validQuery(' ab ')).toBe('ab');
    expect(Array.from(validQuery('x'.repeat(MAX_QUERY + 50)) ?? '')).toHaveLength(MAX_QUERY);
  });
});

describe('searchArguments', () => {
  it('ends the options before the query', () => {
    expect(searchArguments('--help; rm -rf ~', 5, '/w')).toEqual([
      'search', '--json', '-n', '5', '-C', '/w', '--', '--help; rm -rf ~',
    ]);
  });
});

describe('search', () => {
  it('runs the configured program with arguments, no shell, away from the workspace', async () => {
    const calls: { file: string; args: string[]; cwd: string; timeout: number }[] = [];
    const env = fakeEnv((file, args, options, callback) => {
      calls.push({ file, args, cwd: options.cwd, timeout: options.timeout });
      callback(null, document, '');
    });
    const hits = await search(env, settings, '/work', 'idempotent orders', new AbortController().signal);
    expect(hits).toHaveLength(2);
    expect(calls).toEqual([
      {
        file: '/opt/brok',
        args: ['search', '--json', '-n', '7', '-C', '/work', '--', 'idempotent orders'],
        cwd: '/home/me',
        timeout: 9000,
      },
    ]);
  });

  it('says when the workspace folder is missing, without running brok', async () => {
    let ran = false;
    const env = fakeEnv(() => { ran = true; }, { isDirectory: () => false });
    await expect(search(env, settings, '/nope', 'query', new AbortController().signal)).rejects.toMatchObject({ failure: 'workspace' });
    expect(ran).toBe(false);
  });

  const failing = (error: object, stderr = ''): Environment =>
    fakeEnv((_file, _args, _options, callback) => callback(Object.assign(new Error('boom'), error), '', stderr));

  it('names each way it can fail', async () => {
    const signal = new AbortController().signal;
    const failure = (env: Environment) => search(env, settings, '/w', 'query', signal).catch((e: BrokError) => e.failure);
    expect(await failure(failing({ code: 'ENOENT' }))).toBe('not-found');
    expect(await failure(failing({ code: 'ERR_CHILD_PROCESS_STDIO_MAXBUFFER' }))).toBe('too-large');
    expect(await failure(failing({ killed: true }))).toBe('timeout');
    expect(await failure(failing({ code: 2 }, 'error: no workspace'))).toBe('failed');
    expect(await failure(fakeEnv((_f, _a, _o, cb) => cb(null, 'nope', '')))).toBe('invalid');
  });

  it('puts what brok said in a failure, cleaned', async () => {
    const bell = String.fromCharCode(7);
    const error = await search(failing({ code: 2 }, `error:${bell} no workspace\nhere`), settings, '/w', 'query', new AbortController().signal).catch((e) => e);
    expect(error.detail).toBe('error:\ufffd no workspace here');
  });

  it('is aborted, not failed, when the signal fires', async () => {
    const controller = new AbortController();
    const env = fakeEnv((_f, _a, _o, callback) => {
      controller.abort();
      callback(Object.assign(new Error('The operation was aborted'), { name: 'AbortError' }), '', '');
    });
    await expect(search(env, settings, '/w', 'query', controller.signal)).rejects.toMatchObject({ failure: 'aborted' });
    await expect(search(env, settings, '/w', 'query', controller.signal)).rejects.toMatchObject({ failure: 'aborted' });
  });
});

describe('probe', () => {
  it('reports the version and whether the folder is a workspace', async () => {
    let args: string[] = [];
    const env = fakeEnv((_f, a, _o, cb) => { args = a; cb(null, '{"version":"0.26.0","initialized":true}', ''); });
    expect(await probe(env, settings, '/w', new AbortController().signal)).toEqual({ version: '0.26.0', initialized: true });
    expect(args).toEqual(['status', '--json', '-C', '/w']);
    const none = fakeEnv((_f, _a, _o, cb) => cb(null, '{"version":"0.26.0","initialized":false}', ''));
    expect((await probe(none, settings, '/w', new AbortController().signal)).initialized).toBe(false);
  });
});

describe('resolveProgram', () => {
  const win = (files: string[], pathValue: string): Environment =>
    fakeEnv(() => {}, { platform: 'win32', env: { Path: pathValue }, isFile: (p) => files.includes(p) });

  it('looks a bare name up on PATH on Windows, never in the current folder', () => {
    const env = win(['C:\\Tools\\brok.exe'], '.;relative;C:\\Missing;"C:\\Tools"');
    expect(resolveProgram('brok', env)).toBe('C:\\Tools\\brok.exe');
  });

  it('leaves the name alone when PATH has nothing, and paths and other systems alone', () => {
    expect(resolveProgram('brok', win([], 'C:\\Tools'))).toBe('brok');
    expect(resolveProgram('C:\\x\\brok.exe', win([], ''))).toBe('C:\\x\\brok.exe');
    expect(resolveProgram('brok', fakeEnv(() => {}))).toBe('brok');
  });
});

// A real child process, with a stand-in for brok, to prove the arguments reach
// it untouched. Skipped where a shell script cannot be the program.
describe.skipIf(process.platform === 'win32')('with a stand-in brok program', () => {
  let dir: string;
  let program: string;
  let log: string;

  beforeAll(() => {
    dir = mkdtempSync(nodePath.join(tmpdir(), 'brokspace-plugin-'));
    program = nodePath.join(dir, 'brok');
    log = nodePath.join(dir, 'args.txt');
    writeFileSync(
      program,
      `#!/bin/sh
for a in "$@"; do printf '%s\\n' "$a"; done > "${log}"
printf '%s' '{"hits":[{"path":"Notes/a.md","start_line":2,"end_line":2,"content":"x"}]}'
`,
    );
    chmodSync(program, 0o755);
    mkdirSync(nodePath.join(dir, 'work'));
  });

  afterAll(() => rmSync(dir, { recursive: true, force: true }));

  it('passes a hostile query as one argument', async () => {
    const query = '$(touch pwned); `id` "quoted" --json';
    const hits = await search(
      systemEnvironment(dir),
      { ...settings, brokPath: program },
      nodePath.join(dir, 'work'),
      query,
      new AbortController().signal,
    );
    expect(hits).toHaveLength(1);
    const args = readFileSync(log, 'utf8').split('\n');
    expect(args.slice(0, 2)).toEqual(['search', '--json']);
    expect(args).toContain('--');
    expect(args[args.indexOf('--') + 1]).toBe(query);
    expect(() => readFileSync(nodePath.join(dir, 'pwned'))).toThrow();
  });

  it('reports a program that does not exist', async () => {
    await expect(
      search(systemEnvironment(dir), { ...settings, brokPath: nodePath.join(dir, 'missing') }, dir, 'query', new AbortController().signal),
    ).rejects.toMatchObject({ failure: 'not-found' });
  });
});
