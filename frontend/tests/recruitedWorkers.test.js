import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculateMonthlyPay } from '../src/utils/workerPay.js';

test('calculates monthly pay range from hourly rate and weekly hour range', () => {
  const result = calculateMonthlyPay('250', '15-20 hours');
  assert.equal(result.estimated, 17500);
  assert.match(result.display, /15,000.*20,000/);
  assert.match(result.breakdown, /250\/hr/);
});

test('uses fixed monthly pay directly when pay specifies month', () => {
  const result = calculateMonthlyPay('₹12,000 / month', '10-15 hours');
  assert.equal(result.estimated, 12000);
  assert.match(result.display, /12,000.*month/);
});
