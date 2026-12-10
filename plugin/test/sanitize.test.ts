import { describe, expect, it } from 'vitest';
import { cleanLine, snippet } from '../src/sanitize';

const RLO = String.fromCharCode(0x202e);
const ZERO_WIDTH = String.fromCharCode(0x200b);
const ESC = String.fromCharCode(0x1b);

describe('cleanLine', () => {
  it('replaces bidi, zero width and control characters', () => {
    const out = cleanLine(`a${RLO}b${ZERO_WIDTH}c${ESC}[31md`, 100);
    expect(out).not.toContain(RLO);
    expect(out).not.toContain(ZERO_WIDTH);
    expect(out).not.toContain(ESC);
    expect(out.startsWith('a')).toBe(true);
  });

  it('puts one line out of many and keeps accents and emoji', () => {
    expect(cleanLine('decisão\n\n\tde  \r\n API 🚀', 100)).toBe('decisão de API 🚀');
  });

  it('cuts by characters, not bytes', () => {
    expect(Array.from(cleanLine('ção'.repeat(10), 5))).toHaveLength(5);
    expect(cleanLine('short', 5)).toBe('short');
  });
});

describe('snippet', () => {
  it('keeps the first non-empty lines', () => {
    expect(snippet('\n\n# Title\n\nbody one\nbody two\nbody three', 2, 80)).toBe('# Title\nbody one');
  });
});
