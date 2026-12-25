import { type CountryCode, MAIN_COUNTRIES, ROWS } from './data';
import type { Country, CountryLocaleOptions } from './types';

const DEFAULT_LOCALE = 'en';

// Bounds memory on servers that take the locale from each request.
const MAX_CACHED_LOCALES = 20;

type CountryFacts = Omit<Country, 'name'>;

interface SearchEntry {
  readonly country: Country;
  readonly text: string;
}

interface LocaleData {
  readonly byCode: ReadonlyMap<CountryCode, Country>;
  /** Sorted by name. */
  readonly entries: readonly SearchEntry[];
}

const FACTS: readonly CountryFacts[] = ROWS.map(([code, alpha3, numeric, dialCode]) => ({
  code,
  alpha3: alpha3 || undefined,
  numeric: numeric || undefined,
  dialCode: dialCode || undefined,
  flag: toFlag(code),
}));

/** Alpha-2, alpha-3 and numeric codes, all pointing to the same facts. */
const FACTS_BY_ANY_CODE: ReadonlyMap<string, CountryFacts> = new Map(
  FACTS.flatMap((facts) =>
    [facts.code, facts.alpha3, facts.numeric].flatMap((key) =>
      key ? [[key, facts] as const] : [],
    ),
  ),
);

const localeCache = new Map<string, LocaleData>();

// Common abbreviations that are not ISO codes. Without these, "uk" finds Ukraine only.
const ALIASES: ReadonlyMap<string, CountryCode> = new Map([
  ['uk', 'GB'],
  ['uae', 'AE'],
]);

/**
 * Returns all 250 countries, sorted by name in the requested locale: the 249 in
 * ISO 3166-1, plus Kosovo (`XK`).
 */
export function getCountries(options?: CountryLocaleOptions): Country[] {
  return getLocaleData(options).entries.map((entry) => entry.country);
}

/**
 * Looks up a country by its alpha-2, alpha-3 or numeric code, ignoring case.
 *
 * Numeric codes are strings of three digits, so Afghanistan is `'004'`.
 */
export function getCountryByCode(
  code: string,
  options?: CountryLocaleOptions,
): Country | undefined {
  const facts = findFacts(code);
  return facts && getLocaleData(options).byCode.get(facts.code);
}

/** Returns the localized name for an alpha-2, alpha-3 or numeric code. */
export function getCountryName(
  code: string,
  options?: CountryLocaleOptions,
): string | undefined {
  return getCountryByCode(code, options)?.name;
}

/** Returns the flag emoji for an alpha-2, alpha-3 or numeric code. */
export function getCountryFlag(code: string): string | undefined {
  return findFacts(code)?.flag;
}

/** Returns a country's calling code as digits: `getDialCode('IN')` is `'91'`. */
export function getDialCode(code: string): string | undefined {
  return findFacts(code)?.dialCode;
}

/** Checks for an uppercase alpha-2 code in the list, and narrows the type. */
export function isCountryCode(value: unknown): value is CountryCode {
  return typeof value === 'string' && FACTS_BY_ANY_CODE.get(value)?.code === value;
}

/**
 * Returns every country that uses a calling code, with the main country first:
 * `'44'` gives `GB`, then `GG`, `IM` and `JE`. A leading `+` is accepted.
 */
export function getCountriesByDialCode(
  dialCode: string,
  options?: CountryLocaleOptions,
): Country[] {
  const digits = dialCode.trim().replace(/^\+/, '');
  if (!/^\d+$/.test(digits)) return [];

  const { byCode } = getLocaleData(options);
  const main = MAIN_COUNTRIES[digits];
  return FACTS.filter((facts) => facts.dialCode === digits)
    .sort((a, b) => Number(b.code === main) - Number(a.code === main))
    .flatMap((facts) => byCode.get(facts.code) ?? []);
}

/**
 * Finds countries by name, alpha-2 code, alpha-3 code or calling code. An empty query
 * returns every country.
 *
 * Name matching ignores case, accents and punctuation. Exact code matches come
 * first, then names starting with the query, then names with a later word starting
 * with it, then names containing it. Digits are read as a calling code.
 */
export function searchCountries(
  query: string,
  options?: CountryLocaleOptions,
): Country[] {
  const { entries } = getLocaleData(options);
  const dialCode = /^\+?\s*(\d+)$/.exec(query.trim())?.[1];
  if (dialCode) {
    const longerCodes = entries
      .map((entry) => entry.country)
      .filter((c) => c.dialCode !== dialCode && c.dialCode?.startsWith(dialCode));
    return [...getCountriesByDialCode(dialCode, options), ...longerCodes];
  }

  const text = toSearchText(query);
  if (!text) return getCountries(options);

  const exact = ALIASES.get(text) ?? findFacts(text)?.code;
  const ranked: [Country[], Country[], Country[], Country[]] = [[], [], [], []];
  for (const { country, text: name } of entries) {
    if (country.code === exact || country.code.toLowerCase() === text) {
      ranked[0].push(country);
    } else if (name.startsWith(text)) ranked[1].push(country);
    else if (name.includes(` ${text}`)) ranked[2].push(country);
    else if (name.includes(text)) ranked[3].push(country);
  }
  return ranked.flat();
}

function findFacts(code: unknown): CountryFacts | undefined {
  return typeof code === 'string'
    ? FACTS_BY_ANY_CODE.get(code.trim().toUpperCase())
    : undefined;
}

function getLocaleData({
  locale = DEFAULT_LOCALE,
}: CountryLocaleOptions = {}): LocaleData {
  const cached = localeCache.get(locale);
  if (cached) return cached;

  const data = createLocaleData(locale);
  if (localeCache.size >= MAX_CACHED_LOCALES) localeCache.clear();
  localeCache.set(locale, data);
  return data;
}

function createLocaleData(locale: string): LocaleData {
  // English is the fallback for locales the runtime has no data for. The runtime
  // would otherwise use its own default locale, which differs between machines.
  const locales = [locale, DEFAULT_LOCALE];
  const names = new Intl.DisplayNames(locales, { type: 'region' });
  const { compare } = new Intl.Collator(locales);

  // Frozen because the same objects are returned to every caller.
  const countries = FACTS.map((facts): Country =>
    Object.freeze({ ...facts, name: names.of(facts.code) ?? facts.code }),
  ).sort((a, b) => compare(a.name, b.name));

  return {
    byCode: new Map(countries.map((country) => [country.code, country])),
    entries: countries.map((country) => ({ country, text: toSearchText(country.name) })),
  };
}

/** Maps each letter to its regional indicator symbol. A pair renders as a flag. */
function toFlag(code: CountryCode): string {
  const offset = 0x1f1e6 - 0x41;
  return code.replace(/[A-Z]/g, (char) =>
    String.fromCodePoint(char.charCodeAt(0) + offset),
  );
}

function toSearchText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}
