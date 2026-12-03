# Risk formula v1 — locked for MVP

Locked: 3 Dec 2026, after live validation and 28-token calibration.
This is a transparent position-sizing heuristic. It is not a safety guarantee,
price prediction, or exact slippage estimate.

## Inputs

- Solana token mint address.
- Planned capital in USD.
- CoinGecko token data, token info, token pools, and top holders.
- Solana RPC mint account verification.

## Effective liquidity and suggested maximum

- Primary pool means the largest reserve among pools returned by CoinGecko.
- Effective liquidity is the smaller of token-level total reserve and primary
  pool reserve. If token-level total reserve is missing, primary pool reserve
  is used and the fallback is disclosed.
- Suggested maximum is the smaller of:
  - 1% of effective liquidity, and
  - 5% of 24-hour token volume. If token-level volume is missing, primary
    pool 24-hour volume is used and the fallback is disclosed.
- If the oldest returned pool is younger than 7 days, suggested maximum is
  halved.
- If effective liquidity is below $10,000, suggested maximum is $0.

## Verdicts

Reference assets USDC, USDT, and wSOL are labelled reference assets rather
than long-tail verdicts. Their issuer authority is explained, not treated as
a meme-token hard gate.

Avoid when any condition applies:

- Core pool/liquidity evidence is missing.
- Effective liquidity is below $10,000.
- Honeypot is explicitly true.
- Mint or freeze authority is active for a non-reference token.
- Planned capital is above 3x suggested maximum.
- Developer holding is above 15%.
- Top 10 raw holder concentration is above 80% and the oldest returned pool
  is younger than 7 days or effective liquidity is below $100,000.

Caution when no avoid condition applies and any condition applies:

- Planned capital is above suggested maximum.
- Mint or freeze authority is unknown.
- Oldest returned pool is younger than 7 days.
- Primary pool is younger than 24 hours.
- Holder concentration data is missing or encoded as 0%.
- Top 10 raw holder concentration is above 50%.
- One unlabeled holder is above 15%.
- Developer holding is 5% to 15%.
- Token volume/liquidity ratio is above 25.
- Primary-pool volume/liquidity ratio is above 15.
- Token volume/liquidity ratio is below 0.05.

Consider only when no avoid or caution condition applies.

## Data notes

- Honeypot unknown is disclosed but does not block Consider when core data is
  complete. Honeypot true is Avoid.
- Developer holding null is disclosed.
- Raw top-holder concentration can include LP, exchange, treasury, and
  contract wallets. It is never presented as proof of a bundle.
- Pool fragmentation and reserve disagreement are disclosed.
- Oldest returned pool age is not claimed as exact token age.
