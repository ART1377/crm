import assert from 'node:assert/strict';
import test from 'node:test';

import { calculateCommissionShares } from './commission-invoice-utils';

test('calculates the 3% commission on the amount before VAT', () => {
  const result = calculateCommissionShares(10_000_000_000, 3, 1.2);

  assert.deepEqual(result, {
    ourPercent: 1.8,
    totalAmount: 300_000_000,
    companyAmount: 120_000_000,
    ourAmount: 180_000_000,
  });
});

test('keeps company and our rounded amounts equal to the rounded total', () => {
  const result = calculateCommissionShares(101, 3, 1.2);

  assert.equal(result.totalAmount, 3);
  assert.equal(result.companyAmount + result.ourAmount, result.totalAmount);
});

test('recalculates our percentage when the company rate changes', () => {
  const result = calculateCommissionShares(10_000_000_000, 3, 1.5);

  assert.equal(result.ourPercent, 1.5);
  assert.equal(result.companyAmount, 150_000_000);
  assert.equal(result.ourAmount, 150_000_000);
});
