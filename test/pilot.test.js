import test from "node:test";
import assert from "node:assert/strict";
import {
  createPaperPosition,
  evaluatePaperPosition,
  evaluatePilot,
  journalStats,
  normalizeMarket,
  computeTradePnl,
  replayDecision,
} from "../public/pilot.js";

function candles({ start = 1, drift = 0.001, count = 100 } = {}) {
  return Array.from({ length: count }, (_, index) => {
    const close = start * (1 + drift) ** index;
    return {
      timestamp: 1_700_000_000 + index * 900,
      open: close * 0.999,
      high: close * 1.01,
      low: close * 0.99,
      close,
      volumeUsd: 10_000,
    };
  });
}

function evidence(priceUsd = 1.1) {
  return {
    mint: "8TiMkgvsrat9tM2esko8zVTt99LZLpefUM4SnZaziXaQ",
    name: "Test Token",
    symbol: "TEST",
    priceUsd,
    fetchedAt: new Date().toISOString(),
    volumeH24Usd: 240_000,
    holderDistribution: { top10: 25 },
    effectiveLiquidityUsd: 200_000,
    primaryPool: {
      address: "pool",
      tokenSide: "base",
      reserveUsd: 200_000,
      ageHours: 500,
      priceChanges: { h1: 2, h6: 5, h24: 10 },
      volumes: { h1: 20_000, h24: 240_000 },
      transactions: {
        h1: { buys: 80, sells: 50, buyers: 70, sellers: 40, uniqueTraders: 100 },
        h24: { buys: 1000, sells: 800, buyers: 500, sellers: 400, uniqueTraders: 800 },
      },
    },
  };
}

function evaluation(verdict = "consider") {
  return {
    verdict,
    suggestedMaxUsd: 1000,
    avoidReasons: verdict === "avoid" ? ["Honeypot"] : [],
    cautionReasons: [],
  };
}

function market(candleRows = candles()) {
  return {
    candles: candleRows,
    candleCount: candleRows.length,
    lastCloseUsd: candleRows.at(-1)?.close ?? null,
    anomalousVolumeSharePct: 0,
    recentBuyVolumeSharePct: 65,
    recentSellVolumeSharePct: 35,
    fetchedAt: new Date().toISOString(),
    statuses: { ohlcv: 200, trades: 200 },
  };
}

test("normalizeMarket sorts candles and aggregates anomalous/recent flow", () => {
  const now = new Date("2026-12-07T10:00:00Z");
  const result = normalizeMarket(
    { status: 200, data: { data: { attributes: { ohlcv_list: [
      [2000, 2, 3, 1, 2.5, 100],
      [1000, 1, 2, 0.5, 1.5, 50],
    ] } } } },
    { status: 200, data: { data: [
      { attributes: { block_timestamp: "2026-12-07T09:30:00Z", kind: "buy", volume_in_usd: "80", is_anomalous: false } },
      { attributes: { block_timestamp: "2026-12-07T09:40:00Z", kind: "sell", volume_in_usd: "20", is_anomalous: true } },
    ] } },
    now,
  );
  assert.equal(result.candles[0].timestamp, 1000);
  assert.equal(result.anomalousVolumeSharePct, 20);
  assert.equal(result.recentBuyVolumeSharePct, 80);
  assert.equal(result.recentTradeCount, 2);
  assert.equal(result.recentBuyVolumeUsd, 80);
  assert.equal(result.recentSellVolumeUsd, 20);
});

test("evaluatePilot blocks safety vetoes", () => {
  const result = evaluatePilot({
    evidence: evidence(),
    evaluation: evaluation("avoid"),
    market: market(),
  });
  assert.equal(result.action, "avoid");
  assert.equal(result.plan, null);
});

test("evaluatePilot forces WAIT when price is vertically extended", () => {
  const rows = candles({ start: 1, drift: 0.001, count: 99 });
  rows.push({
    timestamp: rows.at(-1).timestamp + 900,
    open: 1.1,
    high: 1.55,
    low: 1.09,
    close: 1.5,
    volumeUsd: 50_000,
  });
  const result = evaluatePilot({
    evidence: evidence(1.5),
    evaluation: evaluation(),
    market: market(rows),
    equityUsd: 1000,
    riskPct: 1.5,
  });
  assert.equal(result.action, "wait");
  assert.ok(result.plan.entryPrice < 1.5);
  assert.ok(result.plan.maxLossUsd <= 15.01);
});

test("evaluatePilot sizes READY plans by risk budget and pool cap", () => {
  const rows = candles({ start: 1, drift: 0.0008, count: 100 });
  const price = rows.at(-1).close;
  const result = evaluatePilot({
    evidence: evidence(price),
    evaluation: evaluation(),
    market: market(rows),
    equityUsd: 1000,
    riskPct: 1.5,
  });
  assert.ok(["ready", "wait"].includes(result.action));
  assert.ok(result.plan.sizeUsd <= 200);
  assert.ok(result.plan.maxLossUsd <= 15.01);
  assert.ok(result.plan.tp1Price > result.plan.entryPrice);
  assert.ok(result.plan.stopPrice < result.plan.entryPrice);
});

test("paper position takes TP1, moves stop, then closes on TP2", () => {
  const pilot = {
    action: "ready",
    plan: {
      entryPrice: 1,
      sizeUsd: 100,
      stopPrice: 0.9,
      tp1Price: 1.15,
      tp2Price: 1.3,
      breakEvenPrice: 1.015,
      riskBudgetUsd: 10,
      roughImpactPct: 0.2,
      timeStopHours: 12,
    },
  };
  const position = createPaperPosition({
    evidence: evidence(1),
    pilot,
    now: new Date("2026-12-07T00:00:00Z"),
  });
  const afterTp1 = evaluatePaperPosition(position, {
    priceUsd: 1.16,
    liquidityUsd: 200_000,
    recentSellVolumeSharePct: 30,
    fetchedAt: "2026-12-07T01:00:00Z",
  });
  assert.equal(afterTp1.status, "open");
  assert.equal(afterTp1.tp1Taken, true);
  assert.equal(afterTp1.remainingFraction, 0.5);
  assert.ok(afterTp1.stopPrice >= 1.015);

  const closed = evaluatePaperPosition(afterTp1, {
    priceUsd: 1.31,
    liquidityUsd: 200_000,
    recentSellVolumeSharePct: 30,
    fetchedAt: "2026-12-07T02:00:00Z",
  });
  assert.equal(closed.status, "closed");
  assert.equal(closed.exitReason, "tp2");
  assert.ok(closed.finalPnlUsd > 0);
});

test("paper position emergency-exits on liquidity collapse", () => {
  const position = createPaperPosition({
    evidence: evidence(1),
    pilot: {
      action: "ready",
      plan: {
        entryPrice: 1,
        sizeUsd: 100,
        stopPrice: 0.9,
        tp1Price: 1.15,
        tp2Price: 1.3,
        breakEvenPrice: 1.015,
        riskBudgetUsd: 10,
        roughImpactPct: 0.2,
        timeStopHours: 12,
      },
    },
    now: new Date("2026-12-07T00:00:00Z"),
  });
  const closed = evaluatePaperPosition(position, {
    priceUsd: 0.98,
    liquidityUsd: 120_000,
    recentSellVolumeSharePct: 40,
    fetchedAt: "2026-12-07T01:00:00Z",
  });
  assert.equal(closed.status, "closed");
  assert.equal(closed.exitReason, "emergency-exit");
});

test("journalStats reports expectancy and drawdown in R", () => {
  const stats = journalStats([
    { status: "closed", closedAt: "2026-12-07T01:00:00Z", finalPnlUsd: -10, finalR: -1, exitReason: "stop-loss" },
    { status: "closed", closedAt: "2026-12-07T02:00:00Z", finalPnlUsd: 20, finalR: 2, exitReason: "tp2" },
  ]);
  assert.equal(stats.closedCount, 2);
  assert.equal(stats.expectancyR, 0.5);
  assert.equal(stats.maxDrawdownR, 1);
});

function readyPilotPlan(overrides = {}) {
  return {
    action: "ready",
    plan: {
      entryPrice: 1,
      sizeUsd: 100,
      stopPrice: 0.9,
      tp1Price: 1.15,
      tp2Price: 1.3,
      breakEvenPrice: 1.015,
      riskBudgetUsd: 10,
      roughImpactPct: 0.2,
      timeStopHours: 12,
      ...overrides,
    },
  };
}

test("normalizeMarket leaves anomalous share unavailable when flag is absent", () => {
  const result = normalizeMarket(
    { status: 200, data: { data: { attributes: { ohlcv_list: [] } } } },
    { status: 200, data: { data: [
      { attributes: { block_timestamp: "2026-12-07T09:30:00Z", kind: "buy", volume_in_usd: "80" } },
    ] } },
    new Date("2026-12-07T10:00:00Z"),
  );
  assert.equal(result.anomalousVolumeSharePct, null);
});

test("evaluatePilot forces WAIT on a 1h pump even near EMA", () => {
  const rows = candles({ start: 1, drift: 0.0008, count: 100 });
  const ev = evidence(rows.at(-1).close);
  ev.primaryPool.priceChanges.h1 = 45;
  const result = evaluatePilot({
    evidence: ev,
    evaluation: evaluation(),
    market: market(rows),
    equityUsd: 1000,
    riskPct: 1.5,
  });
  assert.equal(result.action, "wait");
  assert.equal(result.components.extension, 0);
});

test("daily loss limit blocks WAIT triggers too", () => {
  const rows = candles({ start: 1, drift: 0.0008, count: 100 });
  const ev = evidence(rows.at(-1).close);
  ev.primaryPool.priceChanges.h1 = 45;
  const result = evaluatePilot({
    evidence: ev,
    evaluation: evaluation(),
    market: market(rows),
    equityUsd: 1000,
    riskPct: 1.5,
    dailyLossR: 4,
  });
  assert.equal(result.action, "skip");
});

test("candle catch-up processes completed candle and gap-down stop fill", () => {
  const openedAt = new Date("2026-12-07T00:00:00Z");
  const position = createPaperPosition({
    evidence: evidence(1),
    pilot: readyPilotPlan(),
    now: openedAt,
  });
  const candleTs = Math.floor(openedAt.getTime() / 1000) + 900;
  const closed = evaluatePaperPosition(position, {
    priceUsd: 0.7,
    liquidityUsd: 200_000,
    recentSellVolumeSharePct: 50,
    fetchedAt: "2026-12-07T01:00:00Z",
  }, [{
    timestamp: candleTs,
    open: 0.7,
    high: 0.72,
    low: 0.65,
    close: 0.68,
    volumeUsd: 10_000,
  }]);
  assert.equal(closed.status, "closed");
  assert.equal(closed.exitReason, "stop-loss");
  assert.ok(closed.events.at(-1).price < 0.9);
  assert.equal(closed.lastClosedCandleTs, candleTs);
});

test("liquidity zero triggers emergency exit", () => {
  const position = createPaperPosition({
    evidence: evidence(1),
    pilot: readyPilotPlan(),
    now: new Date("2026-12-07T00:00:00Z"),
  });
  const closed = evaluatePaperPosition(position, {
    priceUsd: 0.99,
    liquidityUsd: 0,
    recentSellVolumeSharePct: 40,
    fetchedAt: "2026-12-07T01:00:00Z",
  });
  assert.equal(closed.status, "closed");
  assert.equal(closed.exitReason, "emergency-exit");
});

test("missing price does not fake a time-stop break-even exit", () => {
  const position = createPaperPosition({
    evidence: evidence(1),
    pilot: readyPilotPlan(),
    now: new Date("2026-12-07T00:00:00Z"),
  });
  const result = evaluatePaperPosition(position, {
    priceUsd: null,
    liquidityUsd: 200_000,
    recentSellVolumeSharePct: 40,
    fetchedAt: "2026-12-07T13:00:00Z",
  });
  assert.equal(result.status, "open");
});

test("evaluatePilot exposes tape detail for holder/flow restoration", () => {
  const rows = candles({ start: 1, drift: 0.0008, count: 100 });
  const result = evaluatePilot({
    evidence: evidence(rows.at(-1).close),
    evaluation: evaluation(),
    market: market(rows),
  });
  assert.equal(result.tape.h1.uniqueTraders, 100);
  assert.ok(Array.isArray(result.tape.flags));
});

test("evaluatePilot fails closed as NO_DATA when core data is missing", () => {
  const ev = evidence();
  ev.holderDistribution = { top10: null };
  const result = evaluatePilot({ evidence: ev, evaluation: evaluation(), market: market() });
  assert.equal(result.action, "no_data");
  assert.ok(result.trace.noDataFields.includes("holderConcentration"));
  assert.equal(result.trace.configVersion, "pilot-policy-2026-12-08-v1");
});

test("computeTradePnl is the single PnL formula", () => {
  assert.deepEqual(computeTradePnl({ quantity: 10, entryPrice: 2, exitPrice: 3, riskBudgetUsd: 5 }), { pnlUsd: 10, r: 2 });
});

test("replayDecision reproduces action from normalized snapshot", () => {
  const ev = evidence();
  const snapshot = { fetchedAt: ev.fetchedAt, evidence: ev, evaluation: evaluation(), market: market(), equityUsd: 1000, riskPct: 1.5 };
  const first = replayDecision(snapshot);
  const second = replayDecision(snapshot);
  assert.equal(first.action, second.action);
  assert.equal(first.trace.configVersion, second.trace.configVersion);
});
