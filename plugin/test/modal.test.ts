import * as nodePath from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BrokError, type Hit } from '../src/brok';
import { type Opener, SearchModal } from '../src/modal';
import { notices } from './stubs/obsidian';

(globalThis as { window?: unknown }).window = globalThis;

// Paths are built for the system the tests run on (the modal maps them with it).
const VAULT = nodePath.resolve('/v');
const WORK = nodePath.resolve('/w');

const hit = (path: string, startLine = 4): Hit => ({
  path,
  startLine,
  endLine: startLine,
  kind: 'memory',
  symbol: '',
  score: 1,
  content: '',
  partition: 'memory',
});

function opener(overrides: Partial<Opener> = {}): Opener {
  return {
    workspace: () => WORK,
    vaultBase: () => VAULT,
    openNote: async () => true,
    describe: (error) => (error instanceof BrokError ? `described ${error.failure}` : 'other'),
    ...overrides,
  };
}

beforeEach(() => {
  notices.length = 0;
  vi.useRealTimers();
});

describe('SearchModal', () => {
  it('does not search for a short query', async () => {
    const searcher = vi.fn(async () => [hit(nodePath.join(VAULT, 'a.md'))]);
    const modal = new SearchModal({} as never, searcher, opener());
    expect(await modal.getSuggestions(' a')).toEqual([]);
    expect(searcher).not.toHaveBeenCalled();
  });

  it('searches once when typing pauses, not for every key', async () => {
    const searcher = vi.fn(async (_q: string, _s: AbortSignal) => [hit(nodePath.join(VAULT, 'a.md'))]);
    const modal = new SearchModal({} as never, searcher, opener());
    const first = modal.getSuggestions('ord');
    const second = modal.getSuggestions('orde');
    const third = modal.getSuggestions('order');
    expect(await first).toEqual([]);
    expect(await second).toEqual([]);
    expect(await third).toHaveLength(1);
    expect(searcher).toHaveBeenCalledTimes(1);
    expect(searcher.mock.calls[0]?.[0]).toBe('order');
  });

  it('shows what went wrong instead of throwing', async () => {
    const searcher = async () => {
      throw new BrokError('not-found', 'brok');
    };
    const modal = new SearchModal({} as never, searcher, opener());
    expect(await modal.getSuggestions('order')).toEqual([]);
    expect(modal.emptyStateText).toBe('described not-found');
  });

  it('cancels the search in flight when the window closes', async () => {
    let signal: AbortSignal | undefined;
    const searcher = (_q: string, s: AbortSignal) =>
      new Promise<Hit[]>((_resolve, reject) => {
        signal = s;
        s.addEventListener('abort', () => reject(new BrokError('aborted')));
      });
    const modal = new SearchModal({} as never, searcher, opener());
    const result = modal.getSuggestions('order');
    await vi.waitFor(() => expect(signal).toBeDefined());
    modal.onClose();
    expect(await result).toEqual([]);
    expect(signal?.aborted).toBe(true);
  });

  it('opens a note of the vault at the line of the result', async () => {
    const openNote = vi.fn(async () => true);
    const modal = new SearchModal({} as never, async () => [], opener({ openNote }));
    await modal.onChooseSuggestion(hit(nodePath.join(VAULT, 'Notes', 'a.md'), 7));
    expect(openNote).toHaveBeenCalledWith('Notes/a.md', 7);
  });

  it('says so when the note is gone from the vault', async () => {
    const modal = new SearchModal({} as never, async () => [], opener({ openNote: async () => false }));
    await modal.onChooseSuggestion(hit(nodePath.join(VAULT, 'Notes', 'a.md')));
    expect(notices).toHaveLength(1);
  });

  it('copies the path of a result outside the vault instead of opening it', async () => {
    const copied: string[] = [];
    Object.defineProperty(globalThis, 'navigator', {
      value: { clipboard: { writeText: async (text: string) => void copied.push(text) } },
      configurable: true,
    });
    const openNote = vi.fn(async () => true);
    const modal = new SearchModal({} as never, async () => [], opener({ openNote }));
    const outside = nodePath.resolve('/home/me/code/src/main.rs');
    await modal.onChooseSuggestion(hit(outside));
    expect(openNote).not.toHaveBeenCalled();
    expect(copied).toEqual([outside]);
  });
});
