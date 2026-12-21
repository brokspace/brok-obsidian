import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, LIMIT_RANGE, normalizeSettings, tokenProblem, wholeNumberProblem } from '../src/settings';

const token = 'a'.repeat(64);

describe('tokenProblem', () => {
  it('accepts empty and a hexadecimal token', () => {
    expect(tokenProblem('')).toBeNull();
    expect(tokenProblem(` ${token} `)).toBeNull();
  });

  it('refuses short or non-hexadecimal text', () => {
    expect(tokenProblem('abc')?.key).toBe('problem.token');
    expect(tokenProblem(`${token.slice(1)}z`)?.key).toBe('problem.token');
    expect(tokenProblem(`${token}\n`)).toBeNull();
    expect(tokenProblem(`${token} x`)?.key).toBe('problem.token');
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
    expect(normalizeSettings({ port: 70000, token: 5, limit: 'many', timeoutSecs: 1e9 })).toEqual(DEFAULT_SETTINGS);
  });

  it('keeps valid values and drops the keys of older versions', () => {
    const out = normalizeSettings({ brokPath: '/opt/brok', workspace: '/w', port: 7800, token, limit: 20, timeoutSecs: 60 });
    expect(out).toEqual({ port: 7800, token, limit: 20, timeoutSecs: 60 });
  });
});
