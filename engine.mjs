export const STARTING_CASH = 100_000; // Cents
export const ETH_UNITS = 1_000_000;
export const FEE_BPS = 25;

export function parsePrices(input) {
  const rows = input.trim().split(/[\n,]+/).map((value) => value.trim());
  if (rows.length > 1000 || rows.some((value) => !/^\d{1,6}(\.\d{1,2})?$/.test(value) || Number(value) <= 0)) {
    throw new Error('Enter 1–1,000 positive USD prices, oldest first, with up to two decimal places.');
  }
  return rows.map((value) => Math.round(Number(value) * 100));
}

export function signal(prices) {
  if (prices.length < 8) return 'Add at least eight prices for a trend signal.';
  const average = (count) => prices.slice(-count).reduce((sum, price) => sum + price, 0) / count;
  const change = average(3) / average(8) - 1;
  if (Math.abs(change) <= FEE_BPS * 2 / 10_000) return 'Weak signal · averages are close.';
  return change > 0 ? 'Strong upward trend · 3-price average above 8-price average.' :
    'Strong downward trend · 3-price average below 8-price average.';
}

export function quote(state, side, amount, price) {
  if (side !== 'buy' && side !== 'sell') throw new Error('Choose buy or sell.');
  if (!/^\d{1,2}(\.\d{1,6})?$/.test(amount) || Number(amount) <= 0) {
    throw new Error('Enter a quantity above zero and below 100 ETH, with up to six decimal places.');
  }
  if (!Number.isSafeInteger(price) || price < 1 || price > 99_999_999) throw new Error('Enter a valid price.');
  const units = Math.round(Number(amount) * ETH_UNITS);
  const gross = Math.round(units * price / ETH_UNITS);
  if (!gross) throw new Error('Order must be worth at least one cent.');
  const fee = Math.ceil(gross * FEE_BPS / 10_000);
  const cashChange = side === 'buy' ? -(gross + fee) : gross - fee;
  const ethChange = side === 'buy' ? units : -units;
  if (state.cash + cashChange < 0) throw new Error('Insufficient simulated USD, including the fee.');
  if (state.units + ethChange < 0) throw new Error('Insufficient simulated ETH.');
  return {side, amount, price, gross, fee, cashChange, ethChange};
}

export function fill(state, order) {
  const checked = quote(state, order.side, order.amount, order.price);
  return {cash: state.cash + checked.cashChange, units: state.units + checked.ethChange};
}
