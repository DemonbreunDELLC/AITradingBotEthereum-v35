import test from 'node:test';
import assert from 'node:assert/strict';
import {parsePrices, quote, fill, signal, STARTING_CASH} from './engine.mjs';

test('import accepts decimal prices and rejects invalid values', () => {
  assert.deepEqual(parsePrices('1900.01, 2000\n2010'), [190001, 200000, 201000]);
  for (const input of ['', 'NaN', '0', '12.001', '-12', '1e3']) {
    assert.throws(() => parsePrices(input));
  }
});

test('preview leaves balances untouched and fill deducts fees in both directions', () => {
  const state = {cash: STARTING_CASH, units: 0};
  const buy = quote(state, 'buy', '0.1', 200000);
  assert.deepEqual(state, {cash: 100000, units: 0});
  assert.equal(buy.fee, 50);
  const bought = fill(state, buy);
  assert.deepEqual(bought, {cash: 79950, units: 100000});
  const sell = quote(bought, 'sell', '0.1', 200000);
  assert.deepEqual(fill(bought, sell), {cash: 99900, units: 0});
});

test('rejects invalid, unfunded, and unaffordable fills', () => {
  const state = {cash: STARTING_CASH, units: 0};
  assert.throws(() => quote(state, 'sell', '0.1', 200000), /Insufficient simulated ETH/);
  assert.throws(() => quote(state, 'buy', '0.5', 200000), /including the fee/);
  assert.throws(() => quote(state, 'buy', '0.0000001', 200000), /six decimal places/);
  const order = quote(state, 'buy', '0.1', 200000);
  assert.throws(() => fill({cash: 0, units: 0}, order), /Insufficient simulated USD/);
});

test('classifies trend and accounts for limited history', () => {
  assert.match(signal([1]), /at least eight/);
  assert.match(signal(Array(8).fill(100)), /Weak/);
  assert.match(signal([100, 100, 100, 100, 100, 120, 120, 120]), /Strong upward/);
  assert.match(signal([120, 120, 120, 120, 120, 100, 100, 100]), /Strong downward/);
});
