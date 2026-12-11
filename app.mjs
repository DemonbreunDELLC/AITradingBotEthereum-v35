import {ASSETS, ASSET_UNITS, createAccount, customAccount, parsePrices, signal, quote, fill} from './engine.mjs';

const get = (id) => document.getElementById(id);
const usd = (cents) => new Intl.NumberFormat('en-US', {style: 'currency', currency: 'USD'}).format(cents / 100);
const pricesInput = get('prices');
const form = get('order');
const portfolio = get('portfolio');
const assetInput = get('asset');
const storageKey = 'crypto-paper-trading-v1';
let saved;
try {
  saved = JSON.parse(sessionStorage.getItem(storageKey));
} catch {
  get('storage-status').textContent = 'Saved session data could not be read.';
}
const priceHistory = new Map(Object.entries(saved?.prices ?? {}));
const trades = saved?.trades ?? [];
const samplePrices = {
  ETH: '1900, 1910, 1905, 1920, 1930, 1945, 1950, 1965',
  SOL: '130, 132, 131, 133, 134, 136, 137, 139',
  BTCB: '80000, 80500, 80300, 80900, 81200, 81800, 82000, 82700',
};
let state = saved?.account ?? createAccount();
let pending;
let prices = [];

function saveSession() {
  try {
    sessionStorage.setItem(storageKey, JSON.stringify({
      account: state,
      prices: Object.fromEntries(priceHistory),
      pair: assetInput.value,
      trades,
    }));
    get('storage-status').textContent = '';
  } catch {
    get('storage-status').textContent = 'Session changes could not be saved. Keep this tab open to retain them.';
  }
}

function showBalance() {
  get('setup').hidden = trades.some((trade) => trade.status === 'Filled');
  const holdings = ASSETS.map((asset) => `${state.holdings[asset] / ASSET_UNITS} ${asset}`);
  get('balance').textContent = [`${usd(state.cash)} cash`, ...holdings].join(' · ');
}

function clearPreview(message = '') {
  pending = undefined;
  get('preview').textContent = message;
  get('actions').hidden = true;
}

function updatePrices(reason = 'Prices changed. Preview the order again.') {
  clearPreview(pending ? reason : '');
  priceHistory.set(assetInput.value, pricesInput.value);
  saveSession();
  prices = [];
  try {
    prices = parsePrices(pricesInput.value);
    get('market').textContent = `Latest entered ${assetInput.value}/USD price ${usd(prices.at(-1))} · ${signal(prices)}`;
  } catch (error) {
    get('market').textContent = pricesInput.value ? error.message : 'Enter prices to preview a trade.';
  }
}

function describe(order) {
  return `${order.side.toUpperCase()} ${order.amount} ${order.asset} at ${usd(order.price)} · value ${usd(order.gross)} · fee ${usd(order.fee)} · ${order.side === 'buy' ? 'total cost' : 'net proceeds'} ${usd(Math.abs(order.cashChange))}`;
}

function showTrade(trade) {
  const item = document.createElement('li');
  item.textContent = `${new Date(trade.time).toLocaleString()} · ${trade.status} · ${describe(trade.order)}`;
  get('log').prepend(item);
}

function log(status, order) {
  const trade = {time: Date.now(), status, order};
  trades.push(trade);
  showTrade(trade);
  saveSession();
}

get('preset').addEventListener('click', () => {
  portfolio.elements.USD.value = '25';
  portfolio.elements.SOL.value = '0.39';
  get('setup-status').textContent = 'Enter your BTCB token quantity, then save your starting balances.';
});
portfolio.addEventListener('submit', (event) => {
  event.preventDefault();
  if (get('setup').hidden) return;
  try {
    state = customAccount(Object.fromEntries(new FormData(portfolio)));
    clearPreview(pending ? 'Balances changed. Preview the order again.' : '');
    showBalance();
    saveSession();
    get('setup-status').textContent = 'Starting balances updated.';
  } catch (error) {
    get('setup-status').textContent = error.message;
  }
});

pricesInput.addEventListener('input', () => updatePrices());
assetInput.addEventListener('change', () => {
  pricesInput.value = priceHistory.get(assetInput.value) ?? '';
  updatePrices('Trading pair changed. Preview the order again.');
});
get('sample').addEventListener('click', () => {
  pricesInput.value = samplePrices[assetInput.value];
  updatePrices();
});
form.addEventListener('input', () => clearPreview(pending ? 'Order changed. Preview it again.' : ''));
form.addEventListener('submit', (event) => {
  event.preventDefault();
  clearPreview();
  try {
    if (!prices.length) throw new Error('Enter price history before previewing.');
    const data = new FormData(form);
    pending = quote(state, assetInput.value, data.get('side'), data.get('amount').trim(), prices.at(-1));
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

if (ASSETS.includes(saved?.pair)) assetInput.value = saved.pair;
pricesInput.value = priceHistory.get(assetInput.value) ?? '';
portfolio.elements.USD.value = state.cash / 100;
for (const asset of ASSETS) portfolio.elements[asset].value = state.holdings[asset] / ASSET_UNITS;
trades.forEach(showTrade);
showBalance();
updatePrices();
