import { describe, expect, it } from 'vitest';
import { BrokError, type Http, type HttpRequest, MAX_QUERY, parseHits, probe, search, validQuery } from '../src/brok';
import { DEFAULT_SETTINGS } from '../src/settings';

(globalThis as { window?: unknown }).window = globalThis;

const token = 'f'.repeat(64);
const settings = { ...DEFAULT_SETTINGS, port: 7799, token, limit: 7, timeoutSecs: 9 };

const document = JSON.stringify({
  hits: [
    { path: 'Notes/a.md', start_line: 3, end_line: 9, kind: 'doc', symbol: '', score: 0.8, content: 'hello', partition: 'memory' },
    { path: '', start_line: 1 },
    'junk',
    { path: 'b.rs', start_line: 0, end_line: -4, content: 5 },
  ],
});

function answering(status: number, text: string, seen: HttpRequest[] = []): Http {
  return (request) => {
    seen.push(request);
    return Promise.resolve({ status, text });
  };
}

const signal = () => new AbortController().signal;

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

describe('search', () => {
  it('posts the query as JSON to the loopback address with the token', async () => {
    const seen: HttpRequest[] = [];
    const hits = await search(answering(200, document, seen), settings, '--help; rm -rf ~', signal());
    expect(hits).toHaveLength(2);
    expect(seen).toEqual([
      {
        url: 'http://127.0.0.1:7799/v1/search',
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: '--help; rm -rf ~', limit: 7 }),
      },
    ]);
  });

  it('names each way it can fail', async () => {
    const failure = (http: Http, s = settings) => search(http, s, 'query', signal()).catch((e: BrokError) => e.failure);
    expect(await failure(answering(200, document), { ...settings, token: '' })).toBe('no-token');
    expect(await failure(() => Promise.reject(new Error('net::ERR_CONNECTION_REFUSED')))).toBe('down');
    expect(await failure(answering(401, '{"error":"wrong token"}'))).toBe('token');
    expect(await failure(answering(404, ''))).toBe('too-old');
    expect(await failure(answering(500, '{"error":"search failed"}'))).toBe('failed');
    expect(await failure(answering(200, 'nope'))).toBe('invalid');
  });

  it('puts what brok said in a failure, cleaned', async () => {
    const bell = String.fromCharCode(7);
    const error = await search(answering(500, JSON.stringify({ error: `bad${bell}\nthing` })), settings, 'q', signal()).catch(
      (e: unknown) => e,
    );
    expect(error).toBeInstanceOf(BrokError);
    expect((error as BrokError).detail).toBe('bad� thing');
  });

  it('is aborted, not failed, when the signal fires', async () => {
    const controller = new AbortController();
    const never: Http = () => new Promise(() => undefined);
    const pending = search(never, settings, 'query', controller.signal);
    controller.abort();
    await expect(pending).rejects.toMatchObject({ failure: 'aborted' });
    await expect(search(never, settings, 'query', controller.signal)).rejects.toMatchObject({ failure: 'aborted' });
  });

  it('gives up after the time limit', async () => {
    const never: Http = () => new Promise(() => undefined);
    await expect(search(never, { ...settings, timeoutSecs: 0.01 }, 'query', signal())).rejects.toMatchObject({ failure: 'timeout' });
  });
});

describe('probe', () => {
  it('reports the version, the workspace and whether it is initialized', async () => {
    const seen: HttpRequest[] = [];
    const body = '{"version":"0.38.0","api":1,"initialized":true,"workspace":"/home/me/work"}';
    expect(await probe(answering(200, body, seen), settings, signal())).toEqual({
      version: '0.38.0',
      initialized: true,
      workspace: '/home/me/work',
    });
    expect(seen[0]).toMatchObject({ url: 'http://127.0.0.1:7799/v1/status', method: 'GET', body: undefined });
    await expect(probe(answering(200, '{"version":"0.38.0"}'), settings, signal())).rejects.toMatchObject({ failure: 'invalid' });
  });
});
