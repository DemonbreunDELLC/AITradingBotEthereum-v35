import test from 'node:test';
import assert from 'node:assert/strict';
import {fetchQuote, isFresh} from './market.mjs';

const reply = (body) => async () => ({ok: true, json: async () => body});

test('extracts Kraken quotes and enforces expiry', async () => {
  const quote = await fetchQuote('SOL', async (url) => {
    assert.match(url, /kraken\.com.*SOLUSD$/);
    return reply({error: [], result: {SOLUSD: {c: ['139.23']}}})();
  });
  assert.equal(quote.price, 13923);
  assert.equal(isFresh(quote, quote.receivedAt + 59_999), true);
  assert.equal(isFresh(quote, quote.receivedAt + 60_000), false);
});

test('uses the highest-liquidity BTCB pool with a matching base token', async () => {
  const pair = {
    chainId: 'bsc',
    baseToken: {address: '0x7130D2A12B9BCBFAE4F2634D864A1EE1CE3EAD9C'},
    dexId: 'pancakeswap',
    priceUsd: '82700.30',
    liquidity: {usd: 50000},
  };
  const quote = await fetchQuote('BTCB', reply([
    {...pair, priceUsd: '50', liquidity: {usd: 100000}, baseToken: {address: 'other'}},
    {...pair, priceUsd: '82000', liquidity: {usd: 5000}},
    pair,
  ]));
  assert.equal(quote.price, 8270030);
  assert.match(quote.source, /pancakeswap/);
});

test('fails closed when providers return no quote or an error', async () => {
  await assert.rejects(fetchQuote('BTCB', reply([])), /usable USD price/);
  await assert.rejects(fetchQuote('ETH', reply({error: ['unavailable']})), /did not return/);
  await assert.rejects(fetchQuote('SOL', async () => ({ok: false})), /temporarily unavailable/);
});
