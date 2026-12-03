# Calibration summary

Risk formula v1 was calibrated on 3 Dec 2026 against 28 live Solana tokens:
3 reference assets, 7 mature tokens, 10 long-tail active tokens, and 8
new/micro tokens. At $500 planned capital the distribution was 9 Consider,
8 Caution, 8 Avoid, and 3 Reference. No new/micro token reached Consider.

Calibration adjustments:
- One unlabeled holder caution threshold moved from 10% to 15% because holder
  labels are often null.
- Token volume/liquidity caution threshold moved from 10 to 25 because active
  Solana long-tail tokens can rotate above 10 without other risk signals.
- Brand-new tokens can have null token-level reserve/volume while pool data
  exists, so the primary pool is used as a disclosed fallback.
