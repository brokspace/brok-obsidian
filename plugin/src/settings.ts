import type { MessageKey } from './i18n';

export interface BrokspaceSettings {
  /** Port of brok's HTTP endpoint on 127.0.0.1 (`runtime.http.port`). */
  port: number;
  /** The workspace's token, printed by `brok daemon token`. */
  token: string;
  limit: number;
  timeoutSecs: number;
}

export const DEFAULT_PORT = 7710;

export const DEFAULT_SETTINGS: BrokspaceSettings = {
  port: DEFAULT_PORT,
  token: '',
  limit: 10,
  timeoutSecs: 30,
};

export const PORT_RANGE = { min: 1, max: 65535 } as const;
export const LIMIT_RANGE = { min: 1, max: 50 } as const;
export const TIMEOUT_RANGE = { min: 5, max: 300 } as const;

/** A problem with a value: a message key and what to put in it. */
export interface Problem {
  key: MessageKey;
  vars?: Record<string, string | number>;
}

/** brok's tokens are hexadecimal; empty means "not set yet". */
export function tokenProblem(value: string): Problem | null {
  const text = value.trim();
  if (text.length === 0) return null;
  if (text.length < 32 || text.length > 256 || !/^[0-9a-fA-F]+$/.test(text)) return { key: 'problem.token' };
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
 * anything): keep what is valid and use the default for the rest. Keys of
 * older versions (`brokPath`, `workspace`) are dropped.
 */
export function normalizeSettings(loaded: unknown): BrokspaceSettings {
  const data = typeof loaded === 'object' && loaded !== null ? (loaded as Record<string, unknown>) : {};
  const token =
    typeof data.token === 'string' && tokenProblem(data.token) === null ? data.token.trim() : DEFAULT_SETTINGS.token;
  return {
    port: clampInt(data.port, DEFAULT_SETTINGS.port, PORT_RANGE),
    token,
    limit: clampInt(data.limit, DEFAULT_SETTINGS.limit, LIMIT_RANGE),
    timeoutSecs: clampInt(data.timeoutSecs, DEFAULT_SETTINGS.timeoutSecs, TIMEOUT_RANGE),
  };
}
