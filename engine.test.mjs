import test from 'node:test';
import assert from 'node:assert/strict';
import {parsePrices, quote, fill, signal, createAccount, customAccount} from './engine.mjs';

test('import accepts decimal prices and rejects invalid values', () => {
  assert.deepEqual(parsePrices('1900.01, 2000\n2010'), [190001, 200000, 201000]);
  for (const input of ['', 'NaN', '0', '12.001', '-12', '1e3']) {
    assert.throws(() => parsePrices(input));
  }
});

test('preview leaves balances untouched and fill deducts fees in both directions', () => {
  const state = createAccount();
  const buy = quote(state, 'ETH', 'buy', '0.1', 200000);
  assert.deepEqual(state, createAccount());
  assert.equal(buy.fee, 50);
  const bought = fill(state, buy);
  assert.deepEqual(bought, {cash: 79950, holdings: {ETH: 100000, SOL: 0, BTCB: 0}});
  const sell = quote(bought, 'ETH', 'sell', '0.1', 200000);
  assert.deepEqual(fill(bought, sell), {...createAccount(), cash: 99900});
});

test('rejects invalid, unfunded, and unaffordable fills', () => {
  const state = createAccount();
  assert.throws(() => quote(state, 'ETH', 'sell', '0.1', 200000), /Insufficient simulated ETH/);
  assert.throws(() => quote(state, 'ETH', 'buy', '0.5', 200000), /including the fee/);
  assert.throws(() => quote(state, 'ETH', 'buy', '0.0000001', 200000), /six decimal places/);
  const order = quote(state, 'ETH', 'buy', '0.1', 200000);
  assert.throws(() => fill({...createAccount(), cash: 0}, order), /Insufficient simulated USD/);
});

test('classifies trend and accounts for limited history', () => {
  assert.match(signal([1]), /at least eight/);
  assert.match(signal(Array(8).fill(100)), /Weak/);
  assert.match(signal([100, 100, 100, 100, 100, 120, 120, 120]), /Strong upward/);
  assert.match(signal([120, 120, 120, 120, 120, 100, 100, 100]), /Strong downward/);
});

test('SOL and BTCB have separate holdings and share simulated USD', () => {
  const account = createAccount();
  const withSol = fill(account, quote(account, 'SOL', 'buy', '2', 15000));
  assert.throws(() => quote(withSol, 'BTCB', 'sell', '0.001', 8000000), /Insufficient simulated BTCB/);
  const withBoth = fill(withSol, quote(withSol, 'BTCB', 'buy', '0.001', 8000000));
  assert.deepEqual(withBoth, {cash: 61905, holdings: {ETH: 0, SOL: 2000000, BTCB: 1000}});
  const sold = fill(withBoth, quote(withBoth, 'BTCB', 'sell', '0.001', 8000000));
  assert.deepEqual(sold, {cash: 69885, holdings: {ETH: 0, SOL: 2000000, BTCB: 0}});
});

test('custom starting portfolio preserves token quantities and rejects invalid values', () => {
  const values = {USD: '25', ETH: '0', SOL: '0.39', BTCB: '0.000395'};
  assert.deepEqual(customAccount(values), {cash: 2500, holdings: {ETH: 0, SOL: 390000, BTCB: 395}});
  assert.throws(() => customAccount({...values, BTCB: '0.0000001'}), /BTCB/);
  assert.throws(() => customAccount({...values, USD: '-1'}), /USD/);
});
