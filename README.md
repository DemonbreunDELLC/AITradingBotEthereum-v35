# AITradingBotEthereum-v35

A browser-based ETH/USD paper-trading simulator. Every session starts with $1,000 in simulated cash. The app uses price history you enter and requires your approval for every simulated fill.

## Run locally

1. Run `python -m http.server 8000 --bind 127.0.0.1` from this directory.
2. Open `http://127.0.0.1:8000`.
3. Paste prices oldest first, or load the built-in sample.
4. Preview a buy or sell and review the quantity, price, and fee. Approve or reject it and check the trade log.

The simulator fills at the latest price in the entered history and applies a 0.25% fee rounded up to the next cent. It models whole cents and millionths of ETH. The trend label compares the most recent 3 and 8 prices, using 0.5% as the threshold for a strong signal. The label describes the entered history. It supplies no probability or forecast.

The app runs locally without accounts, wallets, live quotes, or real orders. Refreshing clears the session and trade log.

## Tests

Run `node --test engine.test.mjs` with Node.js 18 or newer.

## Previous downloads

An earlier page linked to an unverified ZIP archive hosted in another GitHub repository. If you downloaded `Loader_v3.5.zip` from that page, leave it unopened.

## License

See [LICENSE](LICENSE) for the GNU General Public License version 3.
