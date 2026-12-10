import { describe, expect, it } from 'vitest';
import { catalogKeys, pickLocale, portugueseKeys, translate } from '../src/i18n';

describe('i18n', () => {
  it('has the same keys in both languages', () => {
    expect([...portugueseKeys].sort()).toEqual([...catalogKeys].sort());
  });

  it('keeps the placeholders of every message', () => {
    for (const key of catalogKeys) {
      const names = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
      expect(names(translate('pt-BR', key)), key).toEqual(names(translate('en', key)));
    }
  });

  it('picks Portuguese for pt and pt-BR, English otherwise', () => {
    expect(pickLocale('pt')).toBe('pt-BR');
    expect(pickLocale('pt-BR')).toBe('pt-BR');
    expect(pickLocale('pt_BR')).toBe('pt-BR');
    expect(pickLocale('en')).toBe('en');
    expect(pickLocale('ptolemy')).toBe('en');
    expect(pickLocale(null)).toBe('en');
  });

  it('fills placeholders', () => {
    expect(translate('en', 'error.timeout', { secs: 30 })).toBe('brok did not answer within 30 seconds.');
  });
});
