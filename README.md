# @intlkit/countries

ISO 3166-1 country codes, localized names, flag emoji and dial codes for JavaScript and TypeScript. It has no runtime dependencies and runs in browsers and Node.js 22 or later.

```sh
npm install @intlkit/countries
```

## Usage

```ts
import {
  getCountries,
  getCountriesByDialCode,
  getCountryByCode,
  getCountryName,
  searchCountries,
} from '@intlkit/countries';

getCountryByCode('IN');
// {
//   code: 'IN', alpha3: 'IND', numeric: '356',
//   dialCode: '91', flag: '🇮🇳', name: 'India'
// }

getCountryByCode('ind')?.code; // 'IN'
getCountryName('JP', { locale: 'ja' }); // '日本'
getCountriesByDialCode('+44').map((c) => c.code); // ['GB', 'GG', 'IM', 'JE']
searchCountries('uk')[0]?.name; // 'United Kingdom'
getCountries({ locale: 'de' }); // 250 countries, sorted for German
```

## API

| Function                                     | Returns                                                           |
| -------------------------------------------- | ----------------------------------------------------------------- |
| `getCountries(options?)`                     | Every country, sorted by localized name                           |
| `getCountryByCode(code, options?)`           | The country for an alpha-2, alpha-3 or numeric code               |
| `getCountryName(code, options?)`             | Its localized name                                                |
| `getCountryFlag(code)`                       | Its flag emoji                                                    |
| `getDialCode(code)`                          | Its calling code, digits only                                     |
| `getCountriesByDialCode(dialCode, options?)` | Every country using a calling code, main country first            |
| `searchCountries(query, options?)`           | Countries matching a name, code or calling code, best match first |
| `isCountryCode(value)`                       | Whether the value is an uppercase alpha-2 code in the list        |

`options.locale` is a BCP 47 tag and defaults to `'en'`. Lookups return `undefined` for unknown codes.

## Details

- The list has the 249 ISO 3166-1 countries and territories, plus Kosovo. Kosovo has no ISO code, so it uses the common `XK` and its `alpha3` and `numeric` are `undefined`.
- Seven territories have no `dialCode`: `AQ`, `BV`, `GS`, `HM`, `PN`, `TF` and `UM`.
- Names come from the runtime's `Intl.DisplayNames`. A server and a browser with different Unicode data versions can return different names for a few countries. For server rendering, pass the names from the server to the client.
- Windows has no flag emoji glyphs, so most browsers there show the two letters.

## Data sources

ISO codes come from [Unicode CLDR](https://cldr.unicode.org) and dial codes from [libphonenumber-js](https://gitlab.com/catamphetamine/libphonenumber-js). `pnpm generate` rebuilds `src/data.ts` from both.

## License

MIT
