# AITradingBotEthereum-v35

A browser-based paper-trading simulator for ETH/USD, SOL/USD, and BTCB/USD. Each session defaults to $1,000 in simulated cash. Before your first fill, you can customize your starting balances or use the $25 and 0.39 SOL preset. Enter BTCB as a token quantity. Each pair has its own price history and holdings. The pairs share one simulated USD balance. The app uses public market quotes or price history you enter and requires your approval for every simulated fill.

## Run locally

1. Run `python -m http.server 8000 --bind 127.0.0.1` from this directory.
2. Open `http://127.0.0.1:8000`.
3. Select a trading pair and click **Get live USD quote**. Alternatively, choose **Use manual or demo prices**.
4. Preview a buy or sell and review the quantity, price, and fee. Approve or reject it and check the trade log.

The simulator fills at the displayed quote or latest price in the entered history and applies a 0.25% fee rounded up to the next cent. It models whole cents and millionths of each asset. The trend label compares the most recent 3 and 8 prices, using 0.5% as the threshold for a strong signal. The label describes the entered history. It supplies no probability or forecast.

Live ETH and SOL quotes use Kraken's public ticker. BTCB uses the most liquid returned DEX Screener pool on BNB Smart Chain where the base token matches the BTCB contract. The time shown is when the browser retrieved the quote. Live quotes expire in 60 seconds and refresh invalidates any preview. Quotes are indicative. The app requires no account or wallet and submits no real orders. The browser keeps balances, price histories, and the trade log across refreshes in the same tab. A new tab starts a separate session. Pending orders must be previewed again after refreshing.

## Real swaps in MetaMask

Use the official MetaMask Swap link in the app to start a separate wallet swap. To execute a real swap, open Swap in MetaMask, choose the exact assets and networks, enter the amount, and review the wallet's quote, minimum received, and fees before signing. A simulated order is never sent to MetaMask.

## Tests

Run `node --test engine.test.mjs market.test.mjs` with Node.js 18 or newer.

## Previous downloads

An earlier page linked to an unverified ZIP archive hosted in another GitHub repository. If you downloaded `Loader_v3.5.zip` from that page, leave it unopened.

## License

See [LICENSE](LICENSE) for the GNU General Public License version 3.
