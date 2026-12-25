import { describe, expect, it } from 'vitest';
import {
  getCountries,
  getCountriesByDialCode,
  getCountryByCode,
  getCountryFlag,
  getCountryName,
  getDialCode,
  isCountryCode,
  searchCountries,
} from '../src/index';

const codes = (countries: { code: string }[]) => countries.map((c) => c.code);

describe('getCountries', () => {
  it('returns the 249 ISO countries plus Kosovo', () => {
    const countries = getCountries();
    expect(countries).toHaveLength(250);
    expect(countries.filter((c) => c.alpha3 && c.numeric)).toHaveLength(249);
  });

  it('has unique, well-formed codes', () => {
    const iso = getCountries().filter((c) => c.code !== 'XK');
    expect(new Set(iso.map((c) => c.code)).size).toBe(249);
    expect(new Set(iso.map((c) => c.alpha3)).size).toBe(249);
    expect(new Set(iso.map((c) => c.numeric)).size).toBe(249);
    for (const c of iso) {
      expect(c.alpha3).toMatch(/^[A-Z]{3}$/);
      expect(c.numeric).toMatch(/^\d{3}$/);
      expect(c.name).not.toBe(c.code);
    }
  });

  it('leaves out withdrawn, reserved and private codes', () => {
    const all = codes(getCountries());
    for (const code of ['SU', 'AN', 'EU', 'UN', 'AC', 'TA', 'XA', 'ZZ']) {
      expect(all).not.toContain(code);
    }
  });

  it('sorts by name in the requested locale', () => {
    expect(getCountries()[0]?.code).toBe('AF');
    const german = getCountries({ locale: 'de' }).map((c) => c.name);
    expect(german).toEqual([...german].sort(new Intl.Collator('de').compare));
    expect(german).toContain('Österreich');
  });

  it('returns a new array of frozen objects', () => {
    getCountries().pop();
    expect(getCountries()).toHaveLength(250);
    expect(Object.isFrozen(getCountries()[0])).toBe(true);
  });

  it('falls back to English for an unknown locale and rejects a malformed one', () => {
    expect(getCountryName('DE', { locale: 'xx' })).toBe('Germany');
    expect(() => getCountries({ locale: 'not a locale' })).toThrow(RangeError);
  });

  it('gives the same result after the locale cache is cleared', () => {
    for (let i = 0; i < 25; i++) getCountries({ locale: `en-x-t${String(i)}` });
    expect(getCountryName('FR', { locale: 'es' })).toBe('Francia');
  });
});

describe('getCountryByCode', () => {
  it.each(['IN', 'in', 'IND', 'ind', '356', ' IN '])('finds India by %j', (code) => {
    expect(getCountryByCode(code)).toEqual({
      code: 'IN',
      alpha3: 'IND',
      numeric: '356',
      dialCode: '91',
      flag: '🇮🇳',
      name: 'India',
    });
  });

  it('has no ISO alpha-3 or numeric code for Kosovo', () => {
    expect(getCountryByCode('XK')).toMatchObject({
      alpha3: undefined,
      numeric: undefined,
      dialCode: '383',
      name: 'Kosovo',
    });
  });

  it.each(['', 'ZZ', '4', 'toString', undefined, null, 356])('rejects %j', (code) => {
    expect(getCountryByCode(code as string)).toBeUndefined();
  });
});

describe('single value lookups', () => {
  it('returns names, flags and dial codes', () => {
    expect(getCountryName('JP', { locale: 'ja' })).toBe('日本');
    expect(getCountryFlag('usa')).toBe('🇺🇸');
    expect(getDialCode('IN')).toBe('91');
  });

  it('returns undefined for unknown codes', () => {
    expect(getCountryName('ZZ')).toBeUndefined();
    expect(getCountryFlag('ZZ')).toBeUndefined();
    expect(getDialCode('ZZ')).toBeUndefined();
  });

  it('has no dial code for exactly seven territories', () => {
    const without = getCountries().filter((c) => !c.dialCode);
    expect(codes(without).sort()).toEqual(['AQ', 'BV', 'GS', 'HM', 'PN', 'TF', 'UM']);
  });
});

describe('isCountryCode', () => {
  it('accepts only uppercase alpha-2 codes', () => {
    expect(isCountryCode('IN')).toBe(true);
    expect(isCountryCode('XK')).toBe(true);
    for (const value of ['in', 'IND', '356', 'ZZ', '', undefined, 1]) {
      expect(isCountryCode(value)).toBe(false);
    }
  });
});

describe('getCountriesByDialCode', () => {
  it('puts the main country first', () => {
    expect(codes(getCountriesByDialCode('44'))).toEqual(['GB', 'GG', 'IM', 'JE']);
    expect(codes(getCountriesByDialCode('+7'))).toEqual(['RU', 'KZ']);
    expect(getCountriesByDialCode('1')[0]?.code).toBe('US');
  });

  it('returns nothing for unknown or invalid codes', () => {
    for (const code of ['', '999', '+', 'toString']) {
      expect(getCountriesByDialCode(code)).toEqual([]);
    }
  });
});

describe('searchCountries', () => {
  it('returns every country for an empty query', () => {
    expect(searchCountries('  ')).toHaveLength(250);
  });

  it('puts exact code and alias matches first', () => {
    expect(searchCountries('usa')[0]?.code).toBe('US');
    expect(searchCountries('uae')[0]?.code).toBe('AE');
    expect(searchCountries('in')[0]?.code).toBe('IN');
    expect(codes(searchCountries('uk')).slice(0, 2)).toEqual(['GB', 'UA']);
  });

  it('ranks name starts before later words', () => {
    const found = codes(searchCountries('guinea'));
    expect(found.slice(0, 2)).toEqual(['GN', 'GW']);
    expect(found).toContain('PG');
  });

  it('ignores accents, case and punctuation', () => {
    expect(codes(searchCountries('COTE d ivoire'))).toEqual(['CI']);
    expect(codes(searchCountries('osterreich', { locale: 'de' }))).toEqual(['AT']);
  });

  it('matches text inside a word last', () => {
    expect(codes(searchCountries('zerland'))).toEqual(['CH']);
    expect(searchCountries('qqqq')).toEqual([]);
  });

  it('reads digits as a calling code, exact matches first', () => {
    const found = codes(searchCountries('+35'));
    expect(found).toContain('PT');
    expect(codes(searchCountries('7'))).toEqual(['RU', 'KZ']);
  });
});
