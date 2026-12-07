import assert from "node:assert/strict";
import test from "node:test";
import { analyzeRecentMove, analyzeTape, estimateEntry, estimateTradeCosts, evaluateRisk, normalizeEvidence } from "../public/risk.js";
import { createAnalyzer, createRateLimiter, normalizePopularPools } from "../lib/analyze.mjs";

function evidence(overrides = {}) {
  return {
    mint: "11111111111111111111111111111111",
    totalReserveUsd: 500_000,
    volumeH24Usd: 200_000,
    effectiveLiquidityUsd: 500_000,
    primaryPool: {
      reserveUsd: 500_000,
      volumeH24Usd: 200_000,
      ageHours: 720,
      priceChanges: { h1: 2, h6: 4, h24: 8 },
    },
    oldestReturnedPoolAgeHours: 720,
    holderDistribution: { top10: 25 },
    unlabeledMaxHolder: 5,
    developerHoldingPercentage: 0,
    launchpad: { status: "not_reported", graduationPercentage: null },
    mintAuthority: "no",
    freezeAuthority: "no",
    honeypot: "unknown",
    solanaRpc: {
      exists: true,
      accountType: "mint",
      ownerProgram: "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA",
      extensions: [],
      mintAuthority: null,
      freezeAuthority: null,
      error: null,
    },
    reserveFallback: false,
    volumeFallback: false,
    ...overrides,
  };
}

test("tradability cap uses smaller liquidity and volume caps", () => {
  const result = evaluateRisk(evidence(), 100);
  assert.equal(result.suggestedMaxUsd, 2_500);
  assert.equal(result.verdict, "consider");
});

test("capital above tradability cap is caution until 3x", () => {
  assert.equal(evaluateRisk(evidence(), 2_501).verdict, "caution");
  assert.equal(evaluateRisk(evidence(), 7_500).verdict, "caution");
  assert.equal(evaluateRisk(evidence(), 7_501).verdict, "avoid");
});

test("active authority is avoid for non-reference token", () => {
  const result = evaluateRisk(
    evidence({
      mintAuthority: "yes",
      solanaRpc: {
        exists: true,
        accountType: "mint",
        ownerProgram: "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA",
        extensions: [],
        mintAuthority: "11111111111111111111111111111111",
        freezeAuthority: null,
        error: null,
      },
    }),
    100,
  );
  assert.equal(result.verdict, "avoid");
});

test("primary-pool age tiers reduce tradability cap", () => {
  const young = evaluateRisk(
    evidence({
      primaryPool: { reserveUsd: 500_000, volumeH24Usd: 200_000, ageHours: 12 },
      oldestReturnedPoolAgeHours: 720,
    }),
    100,
  );
  assert.equal(young.suggestedMaxUsd, 625);
  assert.equal(young.ageHaircutFactor, 0.25);
  assert.equal(young.verdict, "caution");

  const missingAge = evaluateRisk(
    evidence({
      primaryPool: { reserveUsd: 500_000, volumeH24Usd: 200_000, ageHours: null },
    }),
    100,
  );
  assert.equal(missingAge.suggestedMaxUsd, 1_250);
  assert.equal(missingAge.verdict, "caution");
});

test("dangerous Token-2022 extension is avoid and fee extension blocks consider", () => {
  const rpc = (extensions) => ({
    exists: true,
    accountType: "mint",
    ownerProgram: "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb",
    extensions,
    mintAuthority: null,
    freezeAuthority: null,
    error: null,
  });
  assert.equal(
    evaluateRisk(evidence({ solanaRpc: rpc(["permanentDelegate"]) }), 100).verdict,
    "avoid",
  );
  assert.equal(
    evaluateRisk(evidence({ solanaRpc: rpc(["transferFeeConfig"]) }), 100).verdict,
    "caution",
  );
  assert.equal(
    evaluateRisk(evidence({ solanaRpc: rpc(["tokenMetadata"]) }), 100).verdict,
    "consider",
  );
  assert.equal(
    evaluateRisk(evidence({ solanaRpc: rpc(["pausableConfig"]) }), 100).verdict,
    "avoid",
  );
});

test("dev above 10 avoids and unlabeled holder above 30 is high caution", () => {
  assert.equal(
    evaluateRisk(evidence({ developerHoldingPercentage: 10.1 }), 100).verdict,
    "avoid",
  );
  const result = evaluateRisk(evidence({ unlabeledMaxHolder: 31 }), 100);
  assert.equal(result.verdict, "caution");
  assert.match(result.cautionReasons.join(" "), /exceeds 30%/);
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

test("reference asset does not hide confirmed honeypot", () => {
  const result = evaluateRisk(
    evidence({
      mint: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
      honeypot: true,
    }),
    100,
  );
  assert.equal(result.verdict, "avoid");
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
  assert.equal(result.liquidityCapUsd, 2_500);
  assert.equal(result.volumeCapUsd, 4_000);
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


test("small capital cost scenarios show fee drag and downside", () => {
  const ten = estimateTradeCosts(10, 200_000, 1_000);
  assert.equal(ten.smallCapital, true);
  assert.ok(Math.abs(ten.scenarios[1].costUsd - 0.14975) < 0.00001);
  assert.ok(Math.abs(ten.scenarios[1].breakEvenPct - 1.51) < 0.02);
  assert.ok(ten.downside[2].remainingUsd < 1);
  assert.ok(ten.downside[2].remainingUsd > 0.9);
  assert.equal(ten.pctOfCap, 1);
  assert.ok(ten.roughSizeImpactPct < 0.1);

  const twenty = estimateTradeCosts(20, 20_000, 100);
  assert.ok(Math.abs(twenty.scenarios[2].costUsd - 0.548) < 0.00001);
  assert.ok(twenty.downside[1].lossUsd > 10);
  assert.ok(twenty.downside[1].remainingUsd < 10);
});

test("downside cards include typical round-trip costs and stay bounded", () => {
  for (const [planned, liquidity] of [[50, 53_707], [0.1, 10_000], [25, null], [25, 0]]) {
    const result = estimateTradeCosts(planned, liquidity, 1_000);
    let previousRemaining = planned;
    for (const item of result.downside) {
      assert.ok(Number.isFinite(item.remainingUsd));
      assert.ok(item.remainingUsd >= 0 && item.remainingUsd <= planned);
      assert.ok(item.remainingUsd <= previousRemaining);
      assert.ok(Math.abs(item.lossUsd - (planned - item.remainingUsd)) < 1e-9);
      if (item.remainingUsd === 0) assert.equal(item.recoveryPct, null);
      previousRemaining = item.remainingUsd;
    }
    assert.equal(result.downside.at(-1).remainingUsd, 0);
    assert.equal(result.downside.at(-1).lossUsd, planned);
    assert.equal(result.downside.at(-1).recoveryPct, null);
    assert.equal(result.downside.at(-1).costDragUsd, 0);
  }
  assert.equal(estimateTradeCosts(25, null, 1_000).downsideAssumptions.impactAvailable, false);
  assert.equal(estimateTradeCosts(25, 0, 1_000).downsideAssumptions.impactAvailable, false);
  assert.equal(estimateTradeCosts(25, 10_000, 1_000).downsideAssumptions.impactAvailable, true);
  const subCent = estimateTradeCosts(0.3, 10_000, 1_000).downside.find((item) => item.dropPct === 90);
  assert.ok(subCent.remainingUsd < 0.01);
  assert.equal(subCent.recoveryPct, null);
});

test("entry scenarios use inverse price math", () => {
  const result = estimateEntry(10, 1);
  assert.equal(result.snapshotTokens, 10);
  assert.equal(result.scenarios.at(-1).priceRisePct, 150);
  assert.equal(result.scenarios.at(-1).tokens, 4);
  assert.equal(result.scenarios.at(-1).fewerPct, 60);
});

test("quote-side pool swaps counts but does not fabricate price changes", () => {
  const mint = "Token1111111111111111111111111111111111111";
  const raw = {
    token_data: { status: 200, data: { data: { attributes: { price_usd: "2" } } } },
    token_info: { status: 200, data: { data: { attributes: {} } } },
    token_pools: {
      status: 200,
      data: {
        data: [{
          attributes: {
            name: "SOL / TOKEN",
            reserve_in_usd: "100000",
            quote_token_price_usd: "2",
            price_change_percentage: { m5: "-50", h1: "25", h24: "100" },
            volume_usd: { h1: "10000", h24: "100000" },
            transactions: {
              h1: { buys: 10, sells: 30, buyers: 5, sellers: 15, unique_traders: 18 },
            },
          },
          relationships: {
            base_token: { data: { id: "solana_So11111111111111111111111111111111111111112" } },
            quote_token: { data: { id: `solana_${mint}` } },
            dex: { data: { id: "raydium" } },
          },
        }],
      },
    },
    top_holders: { status: 200, data: { data: { attributes: { holders: [] } } } },
  };
  const result = normalizeEvidence(raw, mint, new Date("2026-12-03T00:00:00Z"));
  assert.equal(result.primaryPool.tokenSide, "quote");
  assert.equal(result.primaryPool.priceUsd, 2);
  assert.equal(result.primaryPool.priceChanges.m5, null);
  assert.equal(result.primaryPool.priceChanges.h24, null);
  assert.equal(result.primaryPool.transactions.h1.buys, 30);
  assert.equal(result.primaryPool.transactions.h1.buyers, 15);
});

test("recent move flags only extreme primary-pool swings", () => {
  const withChanges = (priceChanges) => evidence({ primaryPool: { reserveUsd: 500_000, volumeH24Usd: 200_000, ageHours: 720, priceChanges } });
  assert.equal(analyzeRecentMove(withChanges({ h1: null, h6: null, h24: null })).state, "unavailable");
  assert.equal(analyzeRecentMove(withChanges({ h1: -8, h6: -10, h24: -12 })).state, "within_range");
  assert.equal(analyzeRecentMove(withChanges({ h1: -15, h6: 0, h24: 0 })).state, "sharp_drop");
  assert.equal(analyzeRecentMove(withChanges({ h1: 0, h6: 0, h24: -30 })).state, "sharp_drop");
  assert.equal(analyzeRecentMove(withChanges({ h1: 30, h6: 0, h24: 0 })).state, "sharp_surge");
  assert.equal(analyzeRecentMove(withChanges({ h1: 0, h6: 0, h24: 100 })).state, "sharp_surge");
  assert.equal(analyzeRecentMove(withChanges({ h1: -20, h6: 0, h24: 120 })).state, "whipsaw");
  assert.equal(analyzeRecentMove(withChanges({ h1: 40, h6: null, h24: null })).state, "sharp_surge");

  const dropped = evaluateRisk(withChanges({ h1: -20, h6: -25, h24: -35 }), 100);
  assert.equal(dropped.verdict, "caution");
  assert.ok(dropped.cautionReasons.some((reason) => reason.includes("sharp drop")));
  assert.equal(evaluateRisk(withChanges({ h1: 40, h6: 50, h24: 60 }), 100).verdict, "caution");
  assert.equal(evaluateRisk(withChanges({ h1: -20, h6: 0, h24: 120 }), 100).verdict, "caution");
  assert.equal(evaluateRisk(withChanges({ h1: null, h6: null, h24: null }), 100).verdict, "consider");
  const avoidWithDrop = evaluateRisk(
    { ...withChanges({ h1: -20, h6: -25, h24: -35 }), honeypot: "true" },
    100,
  );
  assert.equal(avoidWithDrop.verdict, "avoid");
});

test("launchpad status normalization distinguishes bonding curve from not reported", () => {
  const rawWithLaunchpad = (launchpadDetails) => ({
    token_data: { status: 200, data: { data: { attributes: { name: "Test", symbol: "TEST", total_reserve_in_usd: "500000", volume_usd: { h24: "200000" }, launchpad_details: launchpadDetails } } } },
    token_info: { status: 200, data: { data: { attributes: { mint_authority: null, freeze_authority: null, is_honeypot: "no", gt_score: 80 } } } },
    token_pools: { status: 200, data: { data: [{ attributes: { reserve_in_usd: "500000", pool_created_at: "2026-11-01T00:00:00Z", volume_usd: { h24: "200000" } } }] } },
    top_holders: { status: 200, data: { data: { attributes: { holders: [] } } } },
  });
  const now = new Date("2026-12-07T00:00:00Z");
  assert.equal(normalizeEvidence(rawWithLaunchpad({ completed: true, graduation_percentage: 100 }), "mint", now).launchpad.status, "graduated");
  assert.equal(normalizeEvidence(rawWithLaunchpad({ completed: false, graduation_percentage: 45 }), "mint", now).launchpad.status, "bonding_curve");
  assert.equal(normalizeEvidence(rawWithLaunchpad({ completed: false, graduation_percentage: 100 }), "mint", now).launchpad.status, "bonding_curve");
  assert.equal(normalizeEvidence(rawWithLaunchpad({}), "mint", now).launchpad.status, "not_reported");
  assert.equal(normalizeEvidence(rawWithLaunchpad({ completed: null, graduation_percentage: null, completed_at: null, migrated_destination_pool_address: null }), "mint", now).launchpad.status, "not_reported");
  assert.equal(normalizeEvidence(rawWithLaunchpad({ graduation_percentage: "55" }), "mint", now).launchpad.status, "bonding_curve");
  assert.equal(normalizeEvidence(rawWithLaunchpad({ completed: null, graduation_percentage: 100, completed_at: "2026-10-09T00:00:00Z" }), "mint", now).launchpad.status, "graduated");
  assert.equal(normalizeEvidence(rawWithLaunchpad({ completed: null, graduation_percentage: 100 }), "mint", now).launchpad.status, "bonding_curve");
  assert.equal(normalizeEvidence(rawWithLaunchpad({ completed_at: "2026-10-09T00:00:00Z" }), "mint", now).launchpad.status, "graduated");
  const infoFallback = rawWithLaunchpad({});
  infoFallback.token_info.data.data.attributes.launchpad_details = { completed: false, graduation_percentage: 20 };
  assert.equal(normalizeEvidence(infoFallback, "mint", now).launchpad.status, "bonding_curve");

  const bonding = evaluateRisk(
    evidence({ launchpad: { status: "bonding_curve", graduationPercentage: 55 } }),
    100,
  );
  assert.equal(bonding.verdict, "caution");
  assert.ok(bonding.cautionReasons.some((reason) => reason.includes("bonding curve")));
  const notReported = evaluateRisk(evidence(), 100);
  assert.equal(notReported.verdict, "consider");
  const graduated = evaluateRisk(
    evidence({ launchpad: { status: "graduated", graduationPercentage: 100 } }),
    100,
  );
  assert.equal(graduated.verdict, "consider");
  assert.ok(graduated.notes.some((note) => note.includes("does not mean low risk")));
  const avoidBonding = evaluateRisk(
    evidence({ honeypot: "true", launchpad: { status: "bonding_curve", graduationPercentage: 55 } }),
    100,
  );
  assert.equal(avoidBonding.verdict, "avoid");
});

test("tape analysis labels velocity pace and bot-like flow descriptively", () => {
  const result = analyzeTape(evidence({
    effectiveLiquidityUsd: 100_000,
    primaryPool: {
      ageHours: 720,
      priceChanges: { m5: 12, m15: 18, h1: 30, h24: 80 },
      volumes: { h1: 50_000, h24: 200_000 },
      transactions: {
        h1: { buys: 900, sells: 100, buyers: 40, sellers: 60, uniqueTraders: 100 },
        h24: { buys: 2_000, sells: 1_000, buyers: 500, sellers: 500, uniqueTraders: 800 },
      },
    },
  }));
  assert.equal(result.velocity, "fast");
  assert.equal(result.volumePace, 6);
  assert.equal(result.paceLabel, "accelerating");
  assert.ok(result.flags.includes("repeat-wallets"));
  assert.ok(result.flags.includes("count-divergence"));
});
