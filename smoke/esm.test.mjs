// Runs against the built package through its own "exports" map.
import assert from 'node:assert/strict';
import test from 'node:test';
import { getCountries, getCountryByCode, searchCountries } from '@intlkit/countries';

test('ESM build works', () => {
  assert.equal(getCountries().length, 250);
  assert.equal(getCountryByCode('IND').code, 'IN');
  assert.equal(searchCountries('uk')[0].code, 'GB');
});
