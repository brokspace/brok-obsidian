// Talks to a running brok over its loopback HTTP endpoint (brok ADR 0050):
// `GET /v1/status` and `POST /v1/search` on 127.0.0.1, with the workspace's
// bearer token. No process is started. Nothing here imports Obsidian, so it is
// tested without it: the request function is given by the caller (Obsidian's
// `requestUrl` in the plugin).

import { cleanLine } from './sanitize';
import type { BrokspaceSettings } from './settings';

export const MIN_QUERY = 2;
export const MAX_QUERY = 500;
/** The first brok release with the HTTP endpoint. */
export const MIN_BROK_VERSION = '0.38.0';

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

export type BrokFailure =
  | 'no-token'
  | 'down'
  | 'token'
  | 'too-old'
  | 'timeout'
  | 'invalid'
  | 'failed'
  | 'aborted';

export class BrokError extends Error {
  constructor(
    readonly failure: BrokFailure,
    readonly detail = '',
  ) {
    super(`${failure}: ${detail}`);
    this.name = 'BrokError';
  }
}

export interface HttpRequest {
  url: string;
  method: 'GET' | 'POST';
  headers: Record<string, string>;
  body?: string;
}

export interface HttpResponse {
  status: number;
  text: string;
}

/** Sends one request. Rejects when nothing answers (connection refused). */
export type Http = (request: HttpRequest) => Promise<HttpResponse>;

export function baseUrl(port: number): string {
  return `http://127.0.0.1:${port}`;
}

function num(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
}

function text(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

/** Reads the `hits` of `brok search --json`; anything that is not a hit is dropped. */
export function parseHits(body: string): Hit[] {
  let document: unknown;
  try {
    document = JSON.parse(body);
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

/** The message of an `{"error": "..."}` answer, cleaned. */
function errorOf(body: string): string {
  try {
    const parsed: unknown = JSON.parse(body);
    if (typeof parsed === 'object' && parsed !== null) return cleanLine(text((parsed as { error?: unknown }).error), 300);
  } catch {
    // not JSON
  }
  return '';
}

/** One request with the token, a time limit and cancellation. */
async function call(
  http: Http,
  settings: BrokspaceSettings,
  path: string,
  signal: AbortSignal,
  body?: unknown,
): Promise<string> {
  const token = settings.token.trim();
  if (token.length === 0) throw new BrokError('no-token');
  if (signal.aborted) throw new BrokError('aborted');
  const headers: Record<string, string> = { Authorization: `Bearer ${token}` };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const request: HttpRequest = {
    url: `${baseUrl(settings.port)}${path}`,
    method: body === undefined ? 'GET' : 'POST',
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  };
  let timer: number | undefined;
  let onAbort: (() => void) | undefined;
  const stop = new Promise<never>((_, reject) => {
    timer = window.setTimeout(() => reject(new BrokError('timeout', String(settings.timeoutSecs))), settings.timeoutSecs * 1000);
    onAbort = () => reject(new BrokError('aborted'));
    signal.addEventListener('abort', onAbort);
  });
  let response: HttpResponse;
  try {
    response = await Promise.race([
      http(request).catch((error: unknown) => {
        throw new BrokError('down', cleanLine(error instanceof Error ? error.message : String(error), 200));
      }),
      stop,
    ]);
  } finally {
    window.clearTimeout(timer);
    if (onAbort) signal.removeEventListener('abort', onAbort);
  }
  if (response.status === 200) return response.text;
  if (response.status === 401) throw new BrokError('token');
  // An older brok has no such route.
  if (response.status === 404) throw new BrokError('too-old');
  throw new BrokError('failed', errorOf(response.text) || `HTTP ${response.status}`);
}

export async function search(http: Http, settings: BrokspaceSettings, query: string, signal: AbortSignal): Promise<Hit[]> {
  const body = await call(http, settings, '/v1/search', signal, { query, limit: settings.limit });
  return parseHits(body);
}

export interface Probe {
  version: string;
  initialized: boolean;
  /** Absolute path of the workspace the running brok serves. */
  workspace: string;
}

/** `GET /v1/status`: whether brok answers, its version and its workspace. */
export async function probe(http: Http, settings: BrokspaceSettings, signal: AbortSignal): Promise<Probe> {
  const body = await call(http, settings, '/v1/status', signal);
  let document: unknown;
  try {
    document = JSON.parse(body);
  } catch {
    throw new BrokError('invalid');
  }
  if (typeof document !== 'object' || document === null) throw new BrokError('invalid');
  const fields = document as Record<string, unknown>;
  const workspace = text(fields.workspace);
  if (workspace.length === 0 || workspace.length > 4096) throw new BrokError('invalid');
  return {
    version: cleanLine(text(fields.version), 40),
    initialized: fields.initialized === true,
    workspace,
  };
}
