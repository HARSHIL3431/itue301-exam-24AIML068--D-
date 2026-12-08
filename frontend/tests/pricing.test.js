import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { estimateParcelCharge, formatCurrency, NEXT_STATUS_MAP } from '../src/utils/pricing.js';

describe('Milestone 3 — Frontend Pricing & Workflow Utilities', () => {
  it('calculates Standard estimate as 50 + 20 * weightKg', () => {
    assert.equal(estimateParcelCharge(2, 'Standard'), 90);
    assert.equal(estimateParcelCharge(0.5, 'Standard'), 60);
  });

  it('calculates Express estimate as (50 + 20 * weightKg) * 1.5', () => {
    assert.equal(estimateParcelCharge(3, 'Express'), 165);
    assert.equal(estimateParcelCharge(2, 'Express'), 135);
  });

  it('returns 0 for non-positive or invalid weight', () => {
    assert.equal(estimateParcelCharge(0, 'Standard'), 0);
    assert.equal(estimateParcelCharge(-5, 'Express'), 0);
    assert.equal(estimateParcelCharge('abc', 'Standard'), 0);
  });

  it('formats INR currency and defines 1-step forward status map', () => {
    assert.equal(formatCurrency(135), '₹135.00');
    assert.equal(NEXT_STATUS_MAP.Booked, 'In Transit');
    assert.equal(NEXT_STATUS_MAP['In Transit'], 'Out for Delivery');
    assert.equal(NEXT_STATUS_MAP['Out for Delivery'], 'Delivered');
    assert.equal(NEXT_STATUS_MAP.Delivered, undefined);
  });
});
