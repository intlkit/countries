import type { CountryCode } from './data';

export interface Country {
  /** ISO 3166-1 alpha-2 code, or `XK` for Kosovo. */
  readonly code: CountryCode;
  /** ISO 3166-1 alpha-3 code: `'IND'`. `undefined` only for `XK`. */
  readonly alpha3: string | undefined;
  /** ISO 3166-1 numeric code, three digits: `'356'`. `undefined` only for `XK`. */
  readonly numeric: string | undefined;
  /**
   * Country calling code, digits only: `'91'`. Several countries can share one.
   * `undefined` for seven territories without their own numbering plan entry, such
   * as `AQ` (Antarctica).
   */
  readonly dialCode: string | undefined;
  /** Flag emoji. Windows has no flag glyphs, so most browsers there show two letters. */
  readonly flag: string;
  /** Display name in the requested locale. */
  readonly name: string;
}

export interface CountryLocaleOptions {
  /**
   * BCP 47 locale for country names. Defaults to `'en'` on every runtime. A malformed
   * tag throws a `RangeError`.
   */
  readonly locale?: string | undefined;
}
