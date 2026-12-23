import test from 'node:test';
import assert from 'node:assert/strict';
import { historyCsv } from '../server/historyCsv.js';

const header = '\uFEFF"Domain";"Shop-Name";"Plattform";"Score";"Note";"Top-Befund"\r\n';

test('exports column headings and respects empty history', () => {
  assert.equal(historyCsv([]), header);
});

test('exports latest finding and escapes punctuation and spreadsheet formulas', () => {
  const csv = historyCsv([{ domain: 'shop.de', shopName: 'A; "B"', platform: 'Shopify', score: 90, grade: 'A', nextSteps: [{ title: ' =1+1' }] }]);
  assert.equal(csv, header + `"shop.de";"A; ""B""";"Shopify";"90";"A";"' =1+1"\r\n`);
});
