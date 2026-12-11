const BTCB_CONTRACT = '0x7130d2a12b9bcbfae4f2634d864a1ee1ce3ead9c';
const KRAKEN = 'https://api.kraken.com/0/public/Ticker';
const DEX_SCREENER = 'https://api.dexscreener.com/tokens/v1/bsc';

async function getJson(url, request) {
  const response = await request(url, {
    cache: 'no-store',
    credentials: 'omit',
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error('The price provider is temporarily unavailable.');
  return response.json();
}

export async function fetchQuote(asset, request = fetch) {
  let rawPrice;
  let source;
  if (asset === 'BTCB') {
    const pairs = await getJson(`${DEX_SCREENER}/${BTCB_CONTRACT}`, request);
    const pair = pairs.filter((entry) =>
      entry.chainId === 'bsc' &&
      entry.baseToken?.address?.toLowerCase() === BTCB_CONTRACT &&
      Number(entry.priceUsd) > 0 &&
      Number(entry.liquidity?.usd) > 0
    ).sort((left, right) => Number(right.liquidity.usd) - Number(left.liquidity.usd))[0];
    rawPrice = pair?.priceUsd;
    source = pair ? `DEX Screener · BNB Smart Chain · ${pair.dexId}` : 'DEX Screener';
  } else if (asset === 'ETH' || asset === 'SOL') {
    const data = await getJson(`${KRAKEN}?pair=${asset}USD`, request);
    if (data.error?.length) throw new Error('Kraken did not return a quote.');
    rawPrice = Object.values(data.result ?? {})[0]?.c?.[0];
    source = 'Kraken · last trade';
  } else {
    throw new Error('Choose ETH, SOL, or BTCB.');
  }

  const price = Math.round(Number(rawPrice) * 100);
  if (!Number.isSafeInteger(price) || price < 1 || price > 99_999_999) {
    throw new Error('The provider did not return a usable USD price.');
  }
  return {price, source, receivedAt: Date.now()};
}

export function isFresh(quote, now = Date.now()) {
  return Boolean(quote && now >= quote.receivedAt && now - quote.receivedAt < 60_000);
}
