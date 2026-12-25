// Runs against the built package through its own "exports" map.
const assert = require('node:assert/strict');
const test = require('node:test');
const { getCountries, getCountryByCode, searchCountries } = require('@intlkit/countries');

test('CommonJS build works', () => {
  assert.equal(getCountries().length, 250);
  assert.equal(getCountryByCode('IND').code, 'IN');
  assert.equal(searchCountries('uk')[0].code, 'GB');
});
