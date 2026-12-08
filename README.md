# Long Tail Pilot

Complete paper-trading loop for Solana long-tail tokens: radar, safety veto,
entry timing, risk-based sizing, locked trade plan, monitored paper exits,
journal, and baseline validation.

Live demo: https://long-tail-risk-gate.vercel.app

Long Tail Pilot evolved from Long Tail Risk Gate after a 24-hour paper run
showed that a static **Consider** label was not enough: buying Consider tokens
lost 26.55%. The old version is archived at git tag `risk-gate-v1-20261207`.

## What it does

1. **Radar** — CoinGecko Solana trending pools, filtered for liquidity and
   activity. Popularity is not presented as safety.
2. **Safety veto** — token authority, Token-2022 extensions, holder
   concentration, developer holding, launchpad state, liquidity, and anomalous
   trade volume can block a setup.
3. **Entry timing** — 15-minute CoinGecko OHLCV, EMA20/EMA50, ATR, recent
   buyer participation, and volume health produce one action:
   **AVOID**, **SKIP**, **WAIT**, or **READY**. Extended prices become WAIT
   with a pullback trigger instead of a chase.
4. **Risk sizing** — paper equity and risk percentage become a dollar risk
   budget. Position size is derived from stop distance and capped by pool
   tradability and 20% of equity.
5. **Locked trade plan** — entry maximum, size, maximum planned loss,
   stop-loss, TP1, TP2, break-even, estimated round-trip cost, and time stop.
6. **Paper monitoring** — READY plans open paper positions; WAIT plans create
   pullback triggers. The app checks open items while open and catches up
   missed candles when reopened. Exits include stop-loss, TP1 plus break-even
   shift, TP2/trailing, time stop, and liquidity/sell-flow emergency exit.
   Paper fills include pessimistic slippage.
7. **Journal** — closed trades are recorded in USD and R with expectancy,
   win rate, drawdown, worst trade, and exit reasons.
8. **Validation** — results must be compared with buying trending tokens and
   the old Consider baseline after slippage. Thresholds are hypotheses until
   forward validation proves them.

Beginner mode shows one action, maximum dollar risk, targets, and plain
reasons in Indonesian or English. Intermediate mode adds setup-score
components and a 15-minute price chart with entry/stop/target lines. The Plan
page also restores the old Risk Gate evidence detail: holder distribution and
largest holders, developer/unlabeled concentration, primary-pool volume and
trade-pattern flags, and top pools. Linked/bundled wallets are explicitly not
checked; concentration and tape flags are signals, not bundle proof.

This is paper trading only. It does not execute real-money trades, predict
prices, guarantee safety, or claim consistent profit.

## Run locally

Requirements: Node.js 20 or newer and a CoinGecko Pro/Analyst API key with
onchain access.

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

Import this repository into Vercel. The static app is served from `public/`,
and `api/analyze.mjs`, `api/popular.mjs`, and `api/health.mjs` run as Node.js
functions. Add `COINGECKO_API_KEY` as a server-side environment variable in
the Vercel project settings, then redeploy. Never commit the key or expose it
as a public/browser environment variable.

## How CoinGecko API is used

The server calls these CoinGecko Pro API endpoints:

- `/onchain/networks/solana/trending_pools` for the radar.
- `/onchain/networks/solana/tokens/{address}` for token reserve, price, market
  cap, FDV, 24-hour volume, and launchpad graduation details when reported.
- `/onchain/networks/solana/tokens/{address}/info` for mint/freeze authority,
  honeypot status, developer holding, holder count, and holder distribution.
- `/onchain/networks/solana/tokens/{address}/pools` for pool reserve, age,
  price-change, volume, and buy/sell transaction windows.
- `/onchain/networks/solana/tokens/{address}/top_holders` for ranked holder
  percentages and labels.
- `/onchain/networks/solana/pools/{pool}/ohlcv/minute?aggregate=15` for
  15-minute candles used in timing, charting, and paper-exit catch-up.
- `/onchain/networks/solana/pools/{pool}/trades` for recent buy/sell USD flow
  and anomalous-trade volume share.

When the submitted token is the quote side of the primary pool, OHLCV/trades
are requested for the quote side and buy/sell counts are oriented to the
submitted token. Base-token price-change windows are not inverted into
fabricated USD moves.

Data provided by CoinGecko API.

## How Solana is used

The server verifies the submitted mint directly through Solana mainnet RPC
`getAccountInfo`: account existence/type, owner program, mint/freeze
authority, supply, decimals, and Token-2022 extensions. RPC evidence overrides
CoinGecko authority fields when they disagree.

## Validation status

The predecessor Risk Gate paper run lost 26.55% over 24 hours. Long Tail Pilot
must beat that methodology and a naive trending baseline after pessimistic
slippage before any edge claim is made. The in-app Validation page shows the
pass criteria and current local journal evidence.

## Screenshots

Screenshots/GIFs for the hackathon submission will be added after UI acceptance.

## Traceability and fail-closed decisions

Every Pilot decision is deterministic code, not an LLM. Thresholds live in `public/config.js` under a versioned policy (`pilot-policy-2026-12-08-v1`). Each decision returns a trace with fetch time, field status (`ok` / `missing` / `stale`), rule name, threshold, actual value, result, formula, and source statuses. Missing or stale core data produces `NO_DATA`, never `READY`. The browser keeps an append-only, hash-chained decision log in local storage; this is tamper-evident locally, not a server-side audit ledger. Backtest/validation claims remain limited until a frozen dataset including dead tokens is run against baselines.

The analyze API also returns a client-exportable snapshot receipt with SHA-256 fingerprints of upstream payloads plus normalized evidence/market for deterministic decision-engine replay. This is not a durable server audit log and does not replay the parser layer. `data/backtest-v1.json` is a small frozen candle-only regression fixture; historical liquidity/holder/authority fields are explicitly `NO_DATA`, so it is not survivorship-bias-free and does not prove edge. Run `node scripts/backtest.mjs` to reproduce its buy-all vs candle-trend-filter report.
