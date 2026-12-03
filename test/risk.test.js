import assert from "node:assert/strict";
import test from "node:test";
import { evaluateRisk, normalizeEvidence } from "../public/risk.js";
import { createAnalyzer, createRateLimiter, normalizePopularPools } from "../lib/analyze.mjs";

function evidence(overrides = {}) {
  return {
    mint: "11111111111111111111111111111111",
    totalReserveUsd: 500_000,
    volumeH24Usd: 200_000,
    effectiveLiquidityUsd: 500_000,
    primaryPool: { reserveUsd: 500_000, volumeH24Usd: 200_000, ageHours: 720 },
    oldestReturnedPoolAgeHours: 720,
    holderDistribution: { top10: 25 },
    unlabeledMaxHolder: 5,
    developerHoldingPercentage: 0,
    mintAuthority: "no",
    freezeAuthority: "no",
    honeypot: "unknown",
    reserveFallback: false,
    volumeFallback: false,
    ...overrides,
  };
}

test("suggested maximum uses smaller liquidity and volume caps", () => {
  const result = evaluateRisk(evidence(), 100);
  assert.equal(result.suggestedMaxUsd, 5_000);
  assert.equal(result.verdict, "consider");
});

test("capital above suggested maximum is caution until 3x", () => {
  assert.equal(evaluateRisk(evidence(), 5_001).verdict, "caution");
  assert.equal(evaluateRisk(evidence(), 15_000).verdict, "caution");
  assert.equal(evaluateRisk(evidence(), 15_001).verdict, "avoid");
});

test("active authority is avoid for non-reference token", () => {
  const result = evaluateRisk(evidence({ mintAuthority: "yes" }), 100);
  assert.equal(result.verdict, "avoid");
});

test("young returned pools halve suggested maximum", () => {
  const result = evaluateRisk(
    evidence({ oldestReturnedPoolAgeHours: 24 }),
    100,
  );
  assert.equal(result.suggestedMaxUsd, 2_500);
  assert.equal(result.verdict, "caution");
});

test("missing holder concentration blocks consider", () => {
  const result = evaluateRisk(
    evidence({ holderDistribution: { top10: null } }),
    100,
  );
  assert.equal(result.verdict, "caution");
});

test("reference asset is not given a long-tail verdict", () => {
  const result = evaluateRisk(
    evidence({
      mint: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
      mintAuthority: "yes",
      freezeAuthority: "yes",
    }),
    100,
  );
  assert.equal(result.verdict, "reference");
});

test("invalid mint is rejected before upstream configuration is needed", async () => {
  const analyzer = createAnalyzer();
  const result = await analyzer.analyze("not-a-mint", 500);
  assert.equal(result.status, 400);
});

test("rate limiter enforces per-client and global caps", () => {
  const allow = createRateLimiter({
    windowMs: 60_000,
    maxPerKey: 2,
    maxGlobal: 3,
  });
  assert.equal(allow("a", 1_000), true);
  assert.equal(allow("a", 1_001), true);
  assert.equal(allow("a", 1_002), false);
  assert.equal(allow("b", 1_003), true);
  assert.equal(allow("c", 1_004), false);
  assert.equal(allow("c", 61_005), true);
});

test("evaluation exposes cap breakdown and planned-capital ratios", () => {
  const result = evaluateRisk(evidence(), 500);
  assert.equal(result.liquidityCapUsd, 5_000);
  assert.equal(result.volumeCapUsd, 10_000);
  assert.equal(result.plannedPctEffectiveLiquidity, 0.1);
  assert.equal(result.plannedPctVolume, 0.25);
});

test("evidence exposes top pools and holders for drill-down", () => {
  const raw = {
    token_data: { status: 200, data: { data: { attributes: {} } } },
    token_info: { status: 200, data: { data: { attributes: {} } } },
    token_pools: {
      status: 200,
      data: {
        data: [
          {
            attributes: { name: "Small", address: "small", reserve_in_usd: "10" },
            relationships: { dex: { data: { id: "orca" } } },
          },
          {
            attributes: { name: "Large", address: "large", reserve_in_usd: "20" },
            relationships: { dex: { data: { id: "raydium" } } },
          },
        ],
      },
    },
    top_holders: {
      status: 200,
      data: {
        data: {
          attributes: {
            holders: [
              { rank: 1, address: "holder", label: "LP", percentage: "12", value: "100" },
            ],
          },
        },
      },
    },
  };
  const result = normalizeEvidence(raw, "mint", new Date("2026-12-03T00:00:00Z"));
  assert.equal(result.pools[0].name, "Large");
  assert.equal(result.pools[0].dex, "raydium");
  assert.equal(result.topHolders[0].label, "LP");
  assert.equal(result.topHolders[0].percentage, 12);
});

test("popular pools exclude reference tokens, dedupe, and backfill", () => {
  const token = (id, address, symbol) => ({
    id,
    type: "token",
    attributes: { address, symbol, name: symbol, image_url: null },
  });
  const pool = (name, base, quote, reserve, volume) => ({
    attributes: {
      name,
      reserve_in_usd: String(reserve),
      volume_usd: { h24: String(volume) },
      base_token_price_usd: "1",
      quote_token_price_usd: "2",
      price_change_percentage: { h24: "3" },
    },
    relationships: {
      base_token: { data: { id: base } },
      quote_token: { data: { id: quote } },
      dex: { data: { id: "raydium" } },
    },
  });
  const payload = {
    data: [
      pool("SOL / USDC", "sol", "usdc", 1_000_000, 10_000_000),
      pool("AAA / SOL", "aaa", "sol", 60_000, 600_000),
      pool("AAA / USDC", "aaa", "usdc", 70_000, 700_000),
      pool("BBB / SOL", "bbb", "sol", 30_000, 150_000),
    ],
    included: [
      token("sol", "So11111111111111111111111111111111111111112", "SOL"),
      token("usdc", "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v", "USDC"),
      token("aaa", "Aaa111111111111111111111111111111111111111", "AAA"),
      token("bbb", "Bbb111111111111111111111111111111111111111", "BBB"),
    ],
  };
  const result = normalizePopularPools(payload);
  assert.deepEqual(result.map((item) => item.symbol), ["AAA", "BBB"]);
  assert.equal(result[0].rank, 2);
});
