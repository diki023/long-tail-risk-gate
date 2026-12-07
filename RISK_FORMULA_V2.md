# Risk formula v2 — validation-audit tightening

Updated: 3 Dec 2026, after web + followed-X validation audit and Antigravity
review. A 7 Dec 2026 risk-gap update is documented at the end; its thresholds
were not recalibrated or backtested. This is a transparent pre-buy risk gate and tradability cap. It is not
a safety guarantee, price prediction, exact slippage estimate, or recommended
position size.

## Inputs

- Solana token mint address.
- Planned capital in USD.
- CoinGecko token data, token info, token pools, and top holders.
- Solana RPC mint account, authority, owner program, and Token-2022 extension
  verification.

## Effective liquidity and tradability cap

- Primary pool means the largest reserve among pools returned by CoinGecko.
- Effective liquidity is the smaller of token-level total reserve and primary
  pool reserve. If token-level total reserve is missing, primary pool reserve
  is used and the fallback is disclosed.
- Tradability cap is the smaller of:
  - 0.5% of effective liquidity, and
  - 2% of 24-hour volume. If token-level volume is missing, primary-pool
    24-hour volume is used and the fallback is disclosed.
- Primary-pool age reduction:
  - younger than 24 hours: ×0.25;
  - 1–7 days: ×0.5;
  - age unavailable: ×0.5 and incomplete-data caution.
- If effective liquidity is below $10,000, tradability cap is $0.

The cap is a liquidity ceiling only. It does not account for the user's total
bankroll or risk tolerance.

## Verdicts

Reference assets USDC, USDT, and wSOL are labelled reference assets rather
than long-tail verdicts. Their issuer authority is explained, not treated as
a meme-token hard gate.

Avoid when any condition applies:

- Core pool/liquidity evidence is missing.
- Effective liquidity is below $10,000.
- Honeypot is explicitly true.
- Mint or freeze authority is active for a non-reference token.
- Dangerous Token-2022 extension is detected: PermanentDelegate,
  NonTransferable, TransferHook, Pausable, or DefaultAccountState whose state
  is not parsed.
- Planned capital is above 3x tradability cap.
- Developer holding is above 10%.
- Top 10 raw holder concentration is above 80% and the primary pool is
  younger than 7 days or effective liquidity is below $100,000.

Caution when no avoid condition applies and any condition applies:

- Planned capital is above tradability cap.
- Mint/freeze authority, holder concentration, or primary-pool age data is
  incomplete.
- Primary pool is younger than 7 days.
- Top 10 raw holder concentration is above 50%.
- One unlabeled holder is above 15%; above 30% is high-severity caution and
  must be verified as pool/lock/exchange/whale.
- Developer holding is 5% to 10%.
- TransferFeeConfig, MintCloseAuthority, ConfidentialTransferMint, or an
  unverified Token-2022 extension is detected.
- Honeypot status is unknown and transfer behaviour is unverified.
- Token volume/liquidity ratio is above 25.
- Primary-pool volume/liquidity ratio is above 15.
- Token volume/liquidity ratio is below 0.05.

Consider only when no avoid or caution condition applies. Honeypot unknown may
be waived only for classic SPL with mint/freeze revoked, or Token-2022 with
authorities revoked and only benign metadata extensions. The UI still states
that a live sell simulation was not run.

## Data notes and not checked

- Raw holder concentration can include LP, exchange, treasury, lock, and
  contract wallets. It is never presented as proof of a bundle.
- Low or unavailable developer holding does not rule out bundled or insider
  wallets.
- Pool fragmentation and reserve disagreement are disclosed.
- Not checked in v2: LP burn/lock status, wallet bundling/snipers/insiders,
  deployer history, concentrated-liquidity depth, and live sell-quote
  simulation.


## 7 Dec 2026 risk-gap update

After a 24-hour virtual paper run exposed repeated entries into falling
`Consider` tokens, the gate added two caution-only context checks. They do
not create `Avoid`, override reference-asset handling, or predict direction:

- Extreme recent primary-pool movement downgrades `Consider` to `Caution`:
  1-hour change at or below -15% or 24-hour change at or below -30% is a sharp
  drop; 1-hour change at or above +30% or 24-hour change at or above +100% is
  a sharp surge. If both fire, it is labelled a sharp whipsaw. Routine moves
  do not change the verdict. Quote-side tokens with unavailable price changes
  are not assigned an invented move.
- CoinGecko `launchpad_details` is normalized to graduated, still on bonding
  curve / migration not confirmed, or not reported. Bonding-curve status is
  `Caution`. Not reported is neutral because established non-launchpad tokens
  normally lack the field. Graduated is disclosed as migration completion,
  not as a safety badge.

Downside cards now estimate typical round-trip costs: 0.5% fee per side,
$0.025 fixed cost per side, and rough constant-product size impact using
current effective liquidity scaled for the price drop. This is an estimate,
not a quote; real crash slippage can be worse if liquidity is withdrawn.
