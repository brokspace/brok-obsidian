import * as nodePath from 'node:path';
import type { MessageKey } from './i18n';

export interface BrokspaceSettings {
  /** The command name (looked up on PATH) or the absolute path of `brok`. */
  brokPath: string;
  /** Absolute path of the Brokspace workspace; empty means the vault folder. */
  workspace: string;
  limit: number;
  timeoutSecs: number;
}

export const DEFAULT_SETTINGS: BrokspaceSettings = {
  brokPath: 'brok',
  workspace: '',
  limit: 10,
  timeoutSecs: 30,
};

export const LIMIT_RANGE = { min: 1, max: 50 } as const;
export const TIMEOUT_RANGE = { min: 5, max: 300 } as const;

/** A problem with a value: a message key and what to put in it. */
export interface Problem {
  key: MessageKey;
  vars?: Record<string, string | number>;
}

/** A C0 control character (U+0000 to U+001F) or DEL (U+007F). */
function hasControl(text: string): boolean {
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    if (code <= 0x1f || code === 0x7f) return true;
  }
  return false;
}

type PathApi = Pick<typeof nodePath, 'isAbsolute'>;

/**
 * A bare command name is looked up on PATH. A path with folders must be
 * absolute: a relative one would be resolved against the workspace, which can
 * be a repository somebody else wrote.
 */
export function brokPathProblem(value: string, api: PathApi = nodePath): Problem | null {
  const text = value.trim();
  if (text.length === 0) return { key: 'problem.brokPathEmpty' };
  if (text.length > 1024 || hasControl(text)) return { key: 'problem.brokPathChars' };
  const bare = !/[\\/]/.test(text);
  if (!bare && !api.isAbsolute(text)) return { key: 'problem.brokPathRelative' };
  return null;
}

export function workspaceProblem(value: string, api: PathApi = nodePath): Problem | null {
  const text = value.trim();
  if (text.length === 0) return null;
  if (text.length > 4096 || hasControl(text)) return { key: 'problem.workspaceChars' };
  if (!(text === '~' || /^~[\\/]/.test(text) || api.isAbsolute(text))) {
    return { key: 'problem.workspaceRelative' };
  }
  return null;
}

export function wholeNumberProblem(
  value: string,
  range: { min: number; max: number },
): Problem | null {
  const text = value.trim();
  const n = Number(text);
  if (!/^\d+$/.test(text) || !Number.isSafeInteger(n) || n < range.min || n > range.max) {
    return { key: 'problem.number', vars: range };
  }
  return null;
}

function clampInt(value: unknown, fallback: number, range: { min: number; max: number }): number {
  return typeof value === 'number' && Number.isInteger(value) && value >= range.min && value <= range.max
    ? value
    : fallback;
}

/**
 * Settings read from `data.json` are untrusted (a synced vault can carry
 * anything): keep what is valid and use the default for the rest.
 */
export function normalizeSettings(loaded: unknown): BrokspaceSettings {
  const data = typeof loaded === 'object' && loaded !== null ? (loaded as Record<string, unknown>) : {};
  const brokPath =
    typeof data.brokPath === 'string' && brokPathProblem(data.brokPath) === null
      ? data.brokPath.trim()
      : DEFAULT_SETTINGS.brokPath;
  const workspace =
    typeof data.workspace === 'string' && workspaceProblem(data.workspace) === null
      ? data.workspace.trim()
      : DEFAULT_SETTINGS.workspace;
  return {
    brokPath,
    workspace,
    limit: clampInt(data.limit, DEFAULT_SETTINGS.limit, LIMIT_RANGE),
    timeoutSecs: clampInt(data.timeoutSecs, DEFAULT_SETTINGS.timeoutSecs, TIMEOUT_RANGE),
  };
}

/** `~` and `~/x` to the home folder; anything else unchanged. */
export function expandHome(value: string, home: string): string {
  if (value === '~') return home;
  if (/^~[\\/]/.test(value)) return nodePath.join(home, value.slice(2));
  return value;
}
