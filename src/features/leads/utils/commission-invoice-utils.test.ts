import assert from 'node:assert/strict';
import test from 'node:test';

import {
  calculateCommissionShares,
  percentageFromAmount,
  resolveCommissionAmounts,
} from './commission-invoice-utils';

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


test('calculates our share when total and company amounts are entered', () => {
  const result = resolveCommissionAmounts(
    { total: 500_000_000, company: 200_000_000, our: 0 },
    'our'
  );
  assert.deepEqual(result, {
    total: 500_000_000,
    company: 200_000_000,
    our: 300_000_000,
  });
});

test('calculates the company share when total and our amounts are entered', () => {
  const result = resolveCommissionAmounts(
    { total: 500_000_000, company: 0, our: 300_000_000 },
    'company'
  );
  assert.deepEqual(result, {
    total: 500_000_000,
    company: 200_000_000,
    our: 300_000_000,
  });
});

test('calculates the total when both individual shares are entered', () => {
  const result = resolveCommissionAmounts(
    { total: 0, company: 200_000_000, our: 300_000_000 },
    'total'
  );
  assert.deepEqual(result, {
    total: 500_000_000,
    company: 200_000_000,
    our: 300_000_000,
  });
});

test('derives percentages from entered money amounts with up to three decimals', () => {
  assert.equal(percentageFromAmount(501_000_000, 10_000_000_000), 5.01);
  assert.equal(percentageFromAmount(200_000_000, 10_000_000_000), 2);
  assert.equal(percentageFromAmount(333_333_333, 10_000_000_000), 3.333);
  assert.equal(percentageFromAmount(1, 100_000), 0.001);
});

test('does not allow a negative calculated share', () => {
  const result = resolveCommissionAmounts(
    { total: 100, company: 150, our: 0 },
    'our'
  );
  assert.deepEqual(result, { total: 100, company: 150, our: 0 });
});
