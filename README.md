# Long Tail Risk Gate

Pre-buy risk gate and tradability cap for Solana long-tail tokens.

Live demo: https://long-tail-risk-gate.vercel.app

Enter a Solana token mint and planned capital in USD. The app uses CoinGecko
pool, liquidity, volume, holder, and token-security data plus direct Solana
RPC mint verification to return **Consider**, **Caution**, **Avoid**, or
**Reference asset**, with a tradability cap and numeric evidence.

The interface uses a beginner-first two-step flow in English or Indonesian:
choose a token, enter planned capital, then read one plain-language answer with
the market absorption limit, top reasons, next step, and a four-point summary
covering capital fit and total-loss risk, an entry price-shift example, recent
activity, and wallet control. Extreme recent pool movement is shown as
volatility context, and launchpad bonding-curve status is flagged when
CoinGecko reports it. A plain-language glossary is available without
opening the detail. On desktop the setup stays in a compact left column beside
the result; result tabs switch between Summary, Reasons, and Data instead of
extending one long page. Reasons groups serious risks, cautions, and data
limitations in plain language with the main checklist and market-limit
calculation; Data contains five question-led number sections, trading markets,
largest accounts, and direct Solana evidence. Entry scenarios show how many fewer
tokens a user would receive if price rises before the transaction lands.
Activity labels are descriptive only, not pump predictions. Fee scenarios are
labelled simulations, not live quotes. Downside cards estimate typical
round-trip fees plus rough size impact; real crash slippage can be worse. A realtime “popular now” strip uses
CoinGecko Solana trending pools, filtered and deduplicated server-side;
popularity is explicitly not presented as safety. Capital scenarios recompute
locally without another API call.

This is a transparent heuristic. It does not predict prices, guarantee safety,
claim exact slippage, or recommend a position size for a user's bankroll.

## Run locally

Requirements: Node.js 20 or newer and a CoinGecko Pro/Analyst API key with onchain access.

```bash
cp .env.example .env
npm start
```

Open `http://localhost:4173`.

The API key is read only by the Node server. It is never sent to the browser.

## Test

```bash
npm test
```

## Deploy on Vercel

Import this repository into Vercel. The static dashboard is served from
`public/`, and `api/analyze.mjs` and `api/health.mjs` run as Node.js
functions. Add `COINGECKO_API_KEY` as a server-side environment variable in
the Vercel project settings, then redeploy. Never commit the key or expose it
as a public/browser environment variable.

## How CoinGecko API is used

The server calls these CoinGecko Pro API endpoints for the submitted Solana
mint:

- `/onchain/networks/solana/tokens/{address}` for token reserve, price, market
  cap, FDV, 24-hour volume, and launchpad graduation details when reported.
- `/onchain/networks/solana/tokens/{address}/info` for mint/freeze authority,
  honeypot status, developer holding, holder count, holder distribution, and
  GT Score.
- `/onchain/networks/solana/tokens/{address}/pools` for returned pool reserve,
  creation time, and 5m/15m/30m/1h/6h/24h price-change, volume, and
  buy/sell transaction and wallet-count windows. When the submitted token is
  the quote side, buy/sell counts are swapped and base-token price-change
  windows are shown as unavailable rather than inverted.
- `/onchain/networks/solana/tokens/{address}/top_holders` for ranked holder
  percentages and labels.

CoinGecko data is attributed in the UI. Missing and `unknown` fields are shown
as data notes or caution reasons, not treated as proof of safety.

## How Solana is used

The server verifies the submitted mint directly through Solana RPC
`getAccountInfo` with `jsonParsed` encoding. It displays the mint account
owner program, mint authority, freeze authority, supply, decimals, Token-2022
extensions when present, and RPC slot.

## Risk formula

See [`RISK_FORMULA_V2.md`](./RISK_FORMULA_V2.md). Formula v1 was calibrated
against 28 live Solana tokens; v2 tightens the cap and missing-data handling
after a web and practitioner validation audit. `RISK_FORMULA_V1.md` is kept as
the historical calibration record.

## Example checks

- BONK: changing planned capital changes the verdict as size grows.
- Pippin: holder concentration triggers caution.
- ANT: active authority triggers avoid.
- USDC: reference-asset handling explains issuer authority.
