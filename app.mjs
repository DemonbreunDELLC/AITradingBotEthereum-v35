import {STARTING_CASH, ETH_UNITS, parsePrices, signal, quote, fill} from './engine.mjs';

const get = (id) => document.getElementById(id);
const usd = (cents) => new Intl.NumberFormat('en-US', {style: 'currency', currency: 'USD'}).format(cents / 100);
const pricesInput = get('prices');
const form = get('order');
let state = {cash: STARTING_CASH, units: 0};
let pending;
let prices = [];

function showBalance() {
  get('balance').textContent = `${usd(state.cash)} cash · ${state.units / ETH_UNITS} ETH`;
}

function clearPreview(message = '') {
  pending = undefined;
  get('preview').textContent = message;
  get('actions').hidden = true;
}

function updatePrices() {
  clearPreview(pending ? 'Prices changed. Preview the order again.' : '');
  prices = [];
  try {
    prices = parsePrices(pricesInput.value);
    get('market').textContent = `Latest entered price ${usd(prices.at(-1))} · ${signal(prices)}`;
  } catch (error) {
    get('market').textContent = pricesInput.value ? error.message : 'Enter prices to preview a trade.';
  }
}

function describe(order) {
  return `${order.side.toUpperCase()} ${order.amount} ETH at ${usd(order.price)} · value ${usd(order.gross)} · fee ${usd(order.fee)} · ${order.side === 'buy' ? 'total cost' : 'net proceeds'} ${usd(Math.abs(order.cashChange))}`;
}

function log(status, order) {
  const item = document.createElement('li');
  item.textContent = `${new Date().toLocaleTimeString()} · ${status} · ${describe(order)}`;
  get('log').prepend(item);
}

pricesInput.addEventListener('input', updatePrices);
get('sample').addEventListener('click', () => {
  pricesInput.value = '1900, 1910, 1905, 1920, 1930, 1945, 1950, 1965';
  updatePrices();
});
form.addEventListener('input', () => clearPreview(pending ? 'Order changed. Preview it again.' : ''));
form.addEventListener('submit', (event) => {
  event.preventDefault();
  clearPreview();
  try {
    if (!prices.length) throw new Error('Enter price history before previewing.');
    const data = new FormData(form);
    pending = quote(state, data.get('side'), data.get('amount').trim(), prices.at(-1));
    get('preview').textContent = describe(pending);
    get('actions').hidden = false;
  } catch (error) {
    clearPreview(error.message);
  }
});
get('approve').addEventListener('click', () => {
  if (!pending) return;
  try {
    state = fill(state, pending);
    log('Filled', pending);
    clearPreview('Simulated order filled.');
    showBalance();
  } catch (error) {
    clearPreview(error.message);
  }
});
get('reject').addEventListener('click', () => {
  if (!pending) return;
  log('Rejected', pending);
  clearPreview('Order rejected.');
});

showBalance();
updatePrices();
