// Runs `brok search --json` and reads the answer. Nothing here imports
// Obsidian, so it is tested without it. The program is started with an
// argument list and no shell, so a query is never interpreted by one.

import { execFile as nodeExecFile } from 'node:child_process';
import { statSync } from 'node:fs';
import * as nodePath from 'node:path';
import { cleanLine } from './sanitize';
import type { BrokspaceSettings } from './settings';

export const MIN_QUERY = 2;
export const MAX_QUERY = 500;
/** Output beyond this is not read: a search for 50 results is far smaller. */
export const MAX_OUTPUT_BYTES = 8 * 1024 * 1024;

export interface Hit {
  path: string;
  startLine: number;
  endLine: number;
  kind: string;
  symbol: string;
  score: number;
  content: string;
  partition: string;
}

export type BrokFailure = 'workspace' | 'not-found' | 'timeout' | 'too-large' | 'invalid' | 'failed' | 'aborted';

export class BrokError extends Error {
  constructor(
    readonly failure: BrokFailure,
    readonly detail = '',
  ) {
    super(`${failure}: ${detail}`);
    this.name = 'BrokError';
  }
}

export interface ExecOptions {
  cwd: string;
  timeout: number;
  maxBuffer: number;
  signal: AbortSignal;
  windowsHide: boolean;
  env: NodeJS.ProcessEnv;
  encoding: 'utf8';
}

export type ExecFile = (
  file: string,
  args: string[],
  options: ExecOptions,
  callback: (error: (Error & { code?: string | number; killed?: boolean }) | null, stdout: string, stderr: string) => void,
) => unknown;

export interface Environment {
  execFile: ExecFile;
  env: NodeJS.ProcessEnv;
  platform: NodeJS.Platform;
  home: string;
  isDirectory(path: string): boolean;
  isFile(path: string): boolean;
}

export function systemEnvironment(home: string): Environment {
  return {
    execFile: nodeExecFile as unknown as ExecFile,
    env: process.env,
    platform: process.platform,
    home,
    isDirectory: (path) => {
      try {
        return statSync(path).isDirectory();
      } catch {
        return false;
      }
    },
    isFile: (path) => {
      try {
        return statSync(path).isFile();
      } catch {
        return false;
      }
    },
  };
}

/**
 * On Windows, starting a bare name searches the current folder first, and the
 * workspace can be a repository somebody else wrote. So look the name up on
 * PATH here (only `.exe`: a `.cmd` needs a shell) and start the full path.
 * Elsewhere the system lookup is used, which does not search the current folder.
 */
export function resolveProgram(name: string, env: Environment): string {
  if (env.platform !== 'win32' || /[\\/]/.test(name)) return name;
  const file = /\.exe$/i.test(name) ? name : `${name}.exe`;
  const pathValue = env.env.Path ?? env.env.PATH ?? '';
  for (const dir of pathValue.split(';')) {
    const folder = dir.trim().replace(/^"(.*)"$/, '$1');
    if (folder.length === 0 || !nodePath.win32.isAbsolute(folder)) continue;
    const candidate = nodePath.win32.join(folder, file);
    if (env.isFile(candidate)) return candidate;
  }
  return name;
}

export function searchArguments(query: string, limit: number, workspace: string): string[] {
  // `--` ends the options, so a query that starts with `-` is still a query.
  return ['search', '--json', '-n', String(limit), '-C', workspace, '--', query];
}

function num(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
}

function text(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

/** Reads the `hits` of `brok search --json`; anything that is not a hit is dropped. */
export function parseHits(stdout: string): Hit[] {
  let document: unknown;
  try {
    document = JSON.parse(stdout);
  } catch {
    throw new BrokError('invalid');
  }
  if (typeof document !== 'object' || document === null || !Array.isArray((document as { hits?: unknown }).hits)) {
    throw new BrokError('invalid');
  }
  const hits: Hit[] = [];
  for (const raw of (document as { hits: unknown[] }).hits) {
    if (typeof raw !== 'object' || raw === null) continue;
    const item = raw as Record<string, unknown>;
    const path = text(item.path);
    if (path.length === 0 || path.length > 4096) continue;
    const startLine = Math.max(1, Math.trunc(num(item.start_line)) || 1);
    hits.push({
      path,
      startLine,
      endLine: Math.max(startLine, Math.trunc(num(item.end_line)) || startLine),
      kind: text(item.kind),
      symbol: text(item.symbol),
      score: num(item.score),
      content: text(item.content),
      partition: text(item.partition),
    });
  }
  return hits;
}

export function validQuery(query: string): string | null {
  const trimmed = query.trim();
  return Array.from(trimmed).length >= MIN_QUERY ? Array.from(trimmed).slice(0, MAX_QUERY).join('') : null;
}

/** Runs brok with these arguments and returns what it printed. */
function run(
  env: Environment,
  settings: BrokspaceSettings,
  args: string[],
  signal: AbortSignal,
): Promise<string> {
  const program = resolveProgram(settings.brokPath, env);
  return new Promise<string>((resolve, reject) => {
    if (signal.aborted) return reject(new BrokError('aborted'));
    env.execFile(
      program,
      args,
      {
        // Not the workspace: a relative program name must never be found there.
        cwd: env.home,
        timeout: settings.timeoutSecs * 1000,
        maxBuffer: MAX_OUTPUT_BYTES,
        signal,
        windowsHide: true,
        env: env.env,
        encoding: 'utf8',
      },
      (error, out, err) => {
        if (!error) return resolve(out);
        if (signal.aborted || error.name === 'AbortError') return reject(new BrokError('aborted'));
        if (error.code === 'ENOENT') return reject(new BrokError('not-found', settings.brokPath));
        if (error.code === 'ERR_CHILD_PROCESS_STDIO_MAXBUFFER') return reject(new BrokError('too-large'));
        if (error.killed) return reject(new BrokError('timeout', String(settings.timeoutSecs)));
        reject(new BrokError('failed', cleanLine(err || error.message, 300)));
      },
    );
  });
}

export async function search(
  env: Environment,
  settings: BrokspaceSettings,
  workspace: string,
  query: string,
  signal: AbortSignal,
): Promise<Hit[]> {
  if (!env.isDirectory(workspace)) throw new BrokError('workspace', workspace);
  const stdout = await run(env, settings, searchArguments(query, settings.limit, workspace), signal);
  return parseHits(stdout);
}

export interface Probe {
  version: string;
  initialized: boolean;
}

/** `brok status --json`: runs, and says whether the folder is a workspace. */
export async function probe(
  env: Environment,
  settings: BrokspaceSettings,
  workspace: string,
  signal: AbortSignal,
): Promise<Probe> {
  if (!env.isDirectory(workspace)) throw new BrokError('workspace', workspace);
  const stdout = await run(env, settings, ['status', '--json', '-C', workspace], signal);
  let document: unknown;
  try {
    document = JSON.parse(stdout);
  } catch {
    throw new BrokError('invalid');
  }
  if (typeof document !== 'object' || document === null) throw new BrokError('invalid');
  const fields = document as Record<string, unknown>;
  return {
    version: cleanLine(text(fields.version), 40),
    initialized: fields.initialized === true,
  };
}
