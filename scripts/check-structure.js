import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const boot = await readFile(new URL('../cafe24/js/detail-boot.js', import.meta.url), 'utf8');
const cafe24Detail = await readFile(
  new URL('../cafe24/js/cafe24-detail.js', import.meta.url),
  'utf8'
);

assert.match(html, /cafe24\/js\/detail-page\.js/);
assert.doesNotMatch(html, /<script>\s*\(function/);
assert.match(boot, /initSmartHeader/);
assert.match(boot, /initCafe24Detail/);
assert.match(cafe24Detail, /renderProductSummary/);
assert.match(cafe24Detail, /figma-product-summary__source/);

console.log('structure check passed');
