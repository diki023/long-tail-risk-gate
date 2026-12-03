import assert from "node:assert/strict";
import test from "node:test";
import { evaluateRisk } from "../public/risk.js";
import { createAnalyzer, createRateLimiter } from "../lib/analyze.mjs";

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
