import { analyzeTape, estimateTradeCosts, toNumber } from "./risk.js";
import { POLICY } from "./config.js";

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const finite = (value) => Number.isFinite(value) ? value : null;

export function normalizeMarket(rawOhlcv, rawTrades, fetchedAt = new Date()) {
  const rows = rawOhlcv?.data?.data?.attributes?.ohlcv_list;
  const candles = (Array.isArray(rows) ? rows : [])
    .map((row) => ({
      timestamp: toNumber(row?.[0]),
      open: toNumber(row?.[1]),
      high: toNumber(row?.[2]),
      low: toNumber(row?.[3]),
      close: toNumber(row?.[4]),
      volumeUsd: toNumber(row?.[5]) ?? 0,
    }))
    .filter((candle) =>
      [candle.timestamp, candle.open, candle.high, candle.low, candle.close]
        .every((value) => value !== null && value > 0),
    )
    .sort((a, b) => a.timestamp - b.timestamp);

  const tradeRows = rawTrades?.data?.data;
  const trades = (Array.isArray(tradeRows) ? tradeRows : [])
    .map((trade) => {
      const attrs = trade?.attributes ?? {};
      return {
        timestamp: attrs.block_timestamp ? Date.parse(attrs.block_timestamp) / 1000 : null,
        kind: attrs.kind === "buy" || attrs.kind === "sell" ? attrs.kind : null,
        volumeUsd: toNumber(attrs.volume_in_usd) ?? 0,
        anomalous: typeof attrs.is_anomalous === "boolean" ? attrs.is_anomalous : null,
        sender: attrs.tx_from_address ?? null,
      };
    })
    .filter((trade) => trade.kind && trade.volumeUsd >= 0);

  const anomalousKnown = trades.some((trade) => typeof trade.anomalous === "boolean");
  const totalTradeVolume = trades.reduce((sum, trade) => sum + trade.volumeUsd, 0);
  const anomalousVolume = trades
    .filter((trade) => trade.anomalous === true)
    .reduce((sum, trade) => sum + trade.volumeUsd, 0);
  const recentCutoff = fetchedAt.getTime() / 1000 - 3600;
  const recentTrades = trades.filter(
    (trade) => trade.timestamp !== null && trade.timestamp >= recentCutoff,
  );
  const recentVolume = recentTrades.reduce((sum, trade) => sum + trade.volumeUsd, 0);
  const recentBuyVolume = recentTrades
    .filter((trade) => trade.kind === "buy")
    .reduce((sum, trade) => sum + trade.volumeUsd, 0);
  const recentSellVolume = recentVolume - recentBuyVolume;

  return {
    candles,
    candleCount: candles.length,
    lastCloseUsd: candles.at(-1)?.close ?? null,
    tradeCount: trades.length,
    anomalousVolumeSharePct:
      anomalousKnown && totalTradeVolume > 0
        ? (anomalousVolume / totalTradeVolume) * 100
        : null,
    recentBuyVolumeSharePct:
      recentVolume > 0 ? (recentBuyVolume / recentVolume) * 100 : null,
    recentSellVolumeSharePct:
      recentVolume > 0 ? (recentSellVolume / recentVolume) * 100 : null,
    recentTradeCount: recentTrades.length,
    recentTradeVolumeUsd: recentVolume,
    recentBuyVolumeUsd: recentBuyVolume,
    recentSellVolumeUsd: recentSellVolume,
    recentNetFlowUsd: recentBuyVolume - recentSellVolume,
    fetchedAt: fetchedAt.toISOString(),
    statuses: {
      ohlcv: rawOhlcv?.status ?? null,
      trades: rawTrades?.status ?? null,
    },
  };
}

export function ema(values, period) {
  const clean = values.filter((value) => Number.isFinite(value) && value > 0);
  if (!clean.length || period <= 0) return null;
  const multiplier = 2 / (period + 1);
  let result = clean[0];
  for (const value of clean.slice(1)) {
    result = value * multiplier + result * (1 - multiplier);
  }
  return result;
}

export function atr(candles, period = 14) {
  if (!Array.isArray(candles) || candles.length < 2) return null;
  const ranges = [];
  for (let index = 1; index < candles.length; index += 1) {
    const candle = candles[index];
    const previousClose = candles[index - 1].close;
    ranges.push(Math.max(
      candle.high - candle.low,
      Math.abs(candle.high - previousClose),
      Math.abs(candle.low - previousClose),
    ));
  }
  const recent = ranges.slice(-period);
  return recent.length
    ? recent.reduce((sum, value) => sum + value, 0) / recent.length
    : null;
}

function reason(code, en, id) {
  return { code, en, id };
}

function safetyState(evidence, evaluation, market) {
  const reasons = [];
  if (evaluation.verdict === "reference") {
    return {
      state: "skip",
      reasons: [reason(
        "reference",
        "Reference asset, not a long-tail trade setup.",
        "Aset referensi, bukan setup trading long-tail.",
      )],
    };
  }
  if (evaluation.verdict === "avoid") {
    return {
      state: "avoid",
      reasons: evaluation.avoidReasons.map((text) => reason("veto", text, text)),
    };
  }
  if ((evidence.effectiveLiquidityUsd ?? 0) < POLICY.minLiquidityUsd) {
    reasons.push(reason(
      "thin-liquidity",
      "Effective liquidity is below $25,000.",
      "Likuiditas efektif di bawah $25.000.",
    ));
    return { state: "avoid", reasons };
  }
  if ((market.anomalousVolumeSharePct ?? 0) > POLICY.maxAnomalousVolumePct) {
    reasons.push(reason(
      "anomalous-flow",
      "Anomalous trades exceed 15% of recent pool volume.",
      "Transaksi abnormal melebihi 15% volume pool terbaru.",
    ));
    return { state: "avoid", reasons };
  }

  const caution = evaluation.cautionReasons.join(" ").toLowerCase();
  const blockers = [
    ["bonding curve", "Token is still on the bonding curve; wait for confirmed migration.", "Token masih di bonding curve; tunggu migrasi terkonfirmasi."],
    ["younger than 24 hours", "Primary pool is younger than 24 hours.", "Pool utama belum berumur 24 jam."],
    ["top 10 raw holder", "Top-10 holder concentration is too high for a beginner setup.", "Konsentrasi 10 holder teratas terlalu tinggi untuk setup pemula."],
    ["unlabeled holder exceeds", "One unlabeled holder is too large to ignore.", "Satu holder tanpa label terlalu besar untuk diabaikan."],
    ["developer holding is between", "Developer holding needs extra caution.", "Kepemilikan developer perlu kehati-hatian ekstra."],
    ["incomplete data", "Core safety data is incomplete.", "Data keamanan inti belum lengkap."],
    ["honeypot status is unknown", "Sell behavior is not verified enough for a READY setup.", "Perilaku jual belum cukup terverifikasi untuk status READY."],
    ["extension", "Token-program extension needs verification.", "Ekstensi token program perlu diverifikasi."],
  ];
  for (const [needle, en, id] of blockers) {
    if (caution.includes(needle)) reasons.push(reason("safety-caution", en, id));
  }
  return { state: reasons.length ? "skip" : "pass", reasons };
}

function timingScore(evidence, market) {
  const candles = market.candles;
  const price = evidence.priceUsd ?? market.lastCloseUsd;
  const closes = candles.map((candle) => candle.close);
  const ema20 = ema(closes, 20);
  const ema50 = ema(closes, 50);
  const atr14 = atr(candles, 14);
  const tape = analyzeTape(evidence);
  const reasons = [];
  const components = {
    extension: 0,
    trend: 0,
    flow: 0,
    volume: 0,
  };
  let forceWait = false;
  let fallingKnife = false;

  if (!price || !ema20 || !atr14 || candles.length < POLICY.minCandles) {
    return {
      score: null,
      components,
      ema20,
      ema50,
      atr14,
      extensionAtr: null,
      forceWait: false,
      fallingKnife: false,
      reasons: [reason(
        "insufficient-candles",
        "Not enough 15-minute candle history to judge entry timing.",
        "Riwayat candle 15 menit belum cukup untuk menilai timing entry.",
      )],
      tape,
    };
  }

  const extensionAtr = (price - ema20) / atr14;
  const h1Change = evidence.primaryPool?.priceChanges?.h1 ?? null;
  if (extensionAtr > POLICY.maxExtensionAtr || (h1Change !== null && h1Change > POLICY.maxHourlySurgePct)) {
    components.extension = 0;
    forceWait = true;
    reasons.push(reason("chasing", "Price is too extended; chasing here has poor reward-to-risk.", "Harga sudah terlalu jauh naik; mengejar di sini reward-to-risk-nya buruk."));
  } else if (extensionAtr >= 0 && extensionAtr <= 1) {
    components.extension = 35;
    reasons.push(reason("pullback-location", "Price is near its short-term average, not vertically extended.", "Harga dekat rata-rata jangka pendek, tidak sedang naik vertikal."));
  } else if (extensionAtr > 1 && extensionAtr <= 1.8) {
    components.extension = 15;
    reasons.push(reason("extended", "Price is somewhat extended above its short-term average.", "Harga agak jauh di atas rata-rata jangka pendek."));
  } else if (extensionAtr < -1.5) {
    components.extension = 5;
    fallingKnife = true;
    reasons.push(reason("falling-knife", "Price is far below its short-term average; bounce is not confirmed.", "Harga jauh di bawah rata-rata jangka pendek; pantulan belum terkonfirmasi."));
  } else {
    components.extension = 22;
    reasons.push(reason("below-average", "Price is below its short-term average without a confirmed reversal yet.", "Harga di bawah rata-rata jangka pendek dan pembalikan belum terkonfirmasi."));
  }

  if (ema50 && price > ema50 && ema20 > ema50) {
    components.trend += 15;
    reasons.push(reason("uptrend", "Short-term trend is above the longer average.", "Tren jangka pendek berada di atas rata-rata yang lebih panjang."));
  } else {
    reasons.push(reason("no-uptrend", "Trend structure is not clearly upward.", "Struktur tren belum jelas naik."));
  }
  const recentLows = candles.slice(-12).map((candle) => candle.low);
  if (recentLows.length === 12) {
    const firstLow = Math.min(...recentLows.slice(0, 6));
    const secondLow = Math.min(...recentLows.slice(6));
    if (secondLow > firstLow) {
      components.trend += 10;
      reasons.push(reason("higher-low", "Recent pullback formed a higher low.", "Pullback terbaru membentuk higher low."));
    }
  }

  const buyerSellerRatio =
    tape.h1.buyers && tape.h1.sellers ? tape.h1.buyers / tape.h1.sellers : null;
  if (buyerSellerRatio !== null && buyerSellerRatio >= 1.15) components.flow += 10;
  if ((market.recentBuyVolumeSharePct ?? 0) >= 55) components.flow += 10;
  if ((tape.h1.uniqueTraders ?? 0) >= 40) components.flow += 5;
  if (components.flow >= 15) {
    reasons.push(reason("flow-support", "Recent buyer participation supports the setup.", "Partisipasi pembeli terbaru mendukung setup."));
  } else {
    reasons.push(reason("flow-weak", "Recent buyer participation is not strong enough yet.", "Partisipasi pembeli terbaru belum cukup kuat."));
  }

  const h1Volume = evidence.primaryPool?.volumes?.h1 ?? null;
  const h24Volume = evidence.primaryPool?.volumes?.h24 ?? null;
  if (h1Volume !== null && h24Volume && h1Volume >= 0.5 * (h24Volume / 24)) {
    components.volume += 8;
  }
  if (!tape.flags.includes("repeat-wallets") && !tape.flags.includes("micro-transactions")) {
    components.volume += 7;
  } else {
    reasons.push(reason("wash-risk", "Activity may be inflated by repeated or micro transactions.", "Aktivitas bisa terlihat ramai karena transaksi berulang atau sangat kecil."));
  }

  return {
    score: Object.values(components).reduce((sum, value) => sum + value, 0),
    components,
    ema20,
    ema50,
    atr14,
    extensionAtr,
    forceWait,
    fallingKnife,
    reasons,
    tape,
  };
}

function buildPlan({ evidence, evaluation, timing, action, equityUsd, riskPct }) {
  const currentPrice = evidence.priceUsd ?? null;
  if (!currentPrice || !timing.atr14) return null;
  const pullbackPrice = timing.ema20
    ? timing.ema20 + 0.3 * timing.atr14
    : currentPrice;
  const entryPrice = action === "wait"
    ? Math.min(currentPrice * 0.97, pullbackPrice)
    : currentPrice;
  const entryMaxPrice = entryPrice * (action === "wait" ? 1.01 : 1.02);
  const recentSwingLow = Math.min(
    ...((evidence._candlesForPlan ?? []).slice(-12).map((candle) => candle.low)),
  );
  const structuralStop = Number.isFinite(recentSwingLow)
    ? Math.min(recentSwingLow - 0.3 * timing.atr14, entryPrice - 1.5 * timing.atr14)
    : entryPrice - 1.5 * timing.atr14;
  const rawStopDistance = (entryPrice - structuralStop) / entryPrice;
  const stopDistance = clamp(rawStopDistance, POLICY.stopDistanceMin, POLICY.stopDistanceMax);
  const stopPrice = entryPrice * (1 - stopDistance);
  const riskBudgetUsd = equityUsd * (riskPct / 100);
  const sizeCapUsd = Math.min(evaluation.suggestedMaxUsd ?? 0, equityUsd * POLICY.maxEquityFraction);
  const impactForSize = (size) => clamp(
    evidence.effectiveLiquidityUsd && size > 0
      ? (size / (evidence.effectiveLiquidityUsd / 2 + size)) * 100
      : 0.5,
    0.05,
    3,
  );
  let sizeUsd = sizeCapUsd;
  let roughImpactPct = impactForSize(sizeUsd);
  let frictionPct = 3 * roughImpactPct + 1.8;
  let effectiveLossPct = stopDistance * 100 + frictionPct;
  for (let iteration = 0; iteration < 3; iteration += 1) {
    const riskSizeUsd = riskBudgetUsd / (effectiveLossPct / 100);
    sizeUsd = Math.min(riskSizeUsd, sizeCapUsd);
    roughImpactPct = impactForSize(sizeUsd);
    frictionPct = 3 * roughImpactPct + 1.8;
    effectiveLossPct = stopDistance * 100 + frictionPct;
  }
  const roundTripFrictionPct = 2 * roughImpactPct + 0.6;
  const costs = estimateTradeCosts(sizeUsd, evidence.effectiveLiquidityUsd, evaluation.suggestedMaxUsd);
  const rDistance = entryPrice - stopPrice;
  return {
    entryPrice,
    entryMaxPrice,
    pullbackPrice: action === "wait" ? entryPrice : null,
    stopPrice,
    stopDistancePct: stopDistance * 100,
    tp1Price: entryPrice + POLICY.tp1R * rDistance,
    tp2Price: entryPrice + POLICY.tp2R * rDistance,
    breakEvenPrice: entryPrice * (1 + roundTripFrictionPct / 100),
    equityUsd,
    riskPct,
    riskBudgetUsd,
    sizeUsd,
    maxLossUsd: sizeUsd * (effectiveLossPct / 100),
    targetProfitTp1Usd: sizeUsd * ((1.5 * rDistance) / entryPrice),
    tradabilityCapUsd: evaluation.suggestedMaxUsd,
    roughImpactPct,
    frictionPct,
    estimatedRoundTripCostUsd: costs?.scenarios?.[1]?.costUsd ?? null,
    timeStopHours: POLICY.timeStopHours,
    triggerExpiryHours: POLICY.triggerExpiryHours,
    maxOpenPositions: POLICY.maxOpenPositions,
    dailyLossLimitR: POLICY.dailyLossLimitR,
  };
}

export function evaluatePilot({
  evidence,
  evaluation,
  market,
  equityUsd = 1000,
  riskPct = 1.5,
  openPositions = 0,
  dailyLossR = 0,
  now = new Date(),
}) {
  const equity = clamp(toNumber(equityUsd) ?? 1000, 10, 10_000_000);
  const risk = clamp(toNumber(riskPct) ?? 1.5, 0.1, 3);
  const safety = safetyState(evidence, evaluation, market);
  const timing = timingScore(evidence, market);
  const reasons = [...safety.reasons, ...timing.reasons];
  let action = "skip";

  if (safety.state === "avoid") action = "avoid";
  else if (safety.state === "skip") action = "skip";
  else if (timing.score === null) action = "skip";
  else if (timing.forceWait && timing.score >= POLICY.forceWaitScore) action = "wait";
  else if (timing.score >= POLICY.readyScore && !timing.fallingKnife) action = "ready";
  else if (timing.score >= POLICY.waitScore && !timing.fallingKnife) action = "wait";
  else action = "skip";

  if (openPositions >= POLICY.maxOpenPositions && action === "ready") {
    action = "wait";
    reasons.unshift(reason("position-limit", "Three paper positions are already open.", "Sudah ada tiga posisi paper terbuka."));
  }
  if (dailyLossR >= POLICY.dailyLossLimitR && ["ready", "wait"].includes(action)) {
    action = "skip";
    reasons.unshift(reason("daily-loss-limit", "Daily loss limit reached; new entries are paused.", "Batas rugi harian tercapai; entry baru dijeda."));
  }

  const planEvidence = { ...evidence, _candlesForPlan: market.candles };
  const plan = ["ready", "wait"].includes(action)
    ? buildPlan({ evidence: planEvidence, evaluation, timing, action, equityUsd: equity, riskPct: risk })
    : null;
  if (plan && plan.sizeUsd < POLICY.minSizeUsd) {
    action = "skip";
    reasons.unshift(reason("size-too-small", "Risk-based size is below $10 after pool and risk limits.", "Ukuran berdasarkan risiko di bawah $10 setelah batas pool dan risiko."));
  }

  const fetchedAt = evidence.fetchedAt ?? market.fetchedAt ?? null;
  const ageMs = fetchedAt ? now.getTime() - new Date(fetchedAt).getTime() : null;
  const fieldStatus = {
    priceUsd: evidence.priceUsd > 0 ? "ok" : "missing",
    liquidityUsd: evidence.effectiveLiquidityUsd > 0 ? "ok" : "missing",
    volume24hUsd: evidence.volumeH24Usd >= 0 && evidence.volumeH24Usd !== null ? "ok" : "missing",
    candles: market.candleCount >= POLICY.minCandles ? "ok" : "missing",
    holderConcentration: evidence.holderDistribution?.top10 !== null && evidence.holderDistribution?.top10 !== undefined ? "ok" : "missing",
    authority: evaluation.cautionReasons?.some((item) => item.toLowerCase().includes("authority status is unknown")) ? "missing" : "ok",
    freshness: ageMs !== null && ageMs <= POLICY.freshnessTtlMs ? "ok" : "stale",
  };
  const noDataFields = Object.entries(fieldStatus).filter(([, status]) => status !== "ok").map(([field]) => field);
  if (noDataFields.length && action !== "avoid") {
    action = "no_data";
    reasons.unshift(reason("no-data", `Cannot judge safely; missing or stale: ${noDataFields.join(", ")}.`, `Tidak bisa dinilai dengan aman; data hilang atau basi: ${noDataFields.join(", ")}.`));
  }
  const trace = {
    configVersion: POLICY.version,
    fetchedAt,
    ageMs,
    fieldStatus,
    noDataFields,
    rules: [
      { name: "min_liquidity_usd", threshold: POLICY.minLiquidityUsd, actual: evidence.effectiveLiquidityUsd ?? null, result: (evidence.effectiveLiquidityUsd ?? 0) >= POLICY.minLiquidityUsd ? "pass" : "fail", formula: "effectiveLiquidityUsd >= minLiquidityUsd" },
      { name: "max_anomalous_volume_pct", threshold: POLICY.maxAnomalousVolumePct, actual: market.anomalousVolumeSharePct ?? null, result: market.anomalousVolumeSharePct === null ? "no_data" : market.anomalousVolumeSharePct <= POLICY.maxAnomalousVolumePct ? "pass" : "fail", formula: "anomalousVolumeSharePct <= maxAnomalousVolumePct" },
      { name: "min_candles", threshold: POLICY.minCandles, actual: market.candleCount, result: market.candleCount >= POLICY.minCandles ? "pass" : "no_data", formula: "candleCount >= minCandles" },
      { name: "ready_score", threshold: POLICY.readyScore, actual: timing.score, result: timing.score === null ? "no_data" : timing.score >= POLICY.readyScore ? "pass" : "fail", formula: "extension(35)+trend(25)+flow(25)+volume(15) >= readyScore" },
      { name: "freshness_ttl_ms", threshold: POLICY.freshnessTtlMs, actual: ageMs, result: ageMs !== null && ageMs <= POLICY.freshnessTtlMs ? "pass" : "no_data", formula: "now - fetchedAt <= freshnessTtlMs" },
    ],
    formulas: {
      sizing: "min(riskBudget/(stopDistance+friction), tradabilityCap, 20% equity)",
      tradabilityCap: "min(0.5% effective liquidity, 2% 24h volume) with pool-age haircut",
      pnl: "quantity*(exitPrice-entryPrice), exit/entry prices include modeled impact/fees",
    },
    inputs: {
      mint: evidence.mint,
      priceUsd: evidence.priceUsd ?? null,
      effectiveLiquidityUsd: evidence.effectiveLiquidityUsd ?? null,
      volumeH24Usd: evidence.volumeH24Usd ?? null,
      candleCount: market.candleCount,
      statuses: { ...(evidence.statuses ?? {}), ...(market.statuses ?? {}) },
    },
  };

  return {
    action,
    trace,
    score: timing.score,
    components: timing.components,
    ema20: timing.ema20,
    ema50: timing.ema50,
    atr14: timing.atr14,
    extensionAtr: timing.extensionAtr,
    safetyState: safety.state,
    tape: timing.tape,
    reasons: reasons.slice(0, 6),
    plan: ["skip", "avoid", "no_data"].includes(action) ? null : plan,
    thresholdsValidated: false,
  };
}

export function createPaperPosition({ evidence, pilot, now = new Date() }) {
  if (!pilot?.plan || pilot.action !== "ready") return null;
  const plan = pilot.plan;
  const fillPrice = plan.entryPrice * (1 + (plan.roughImpactPct + 0.3) / 100);
  const unrealizedPnlUsd =
    (plan.entryPrice - fillPrice) / fillPrice * plan.sizeUsd;
  return {
    id: `${evidence.mint}-${now.getTime()}`,
    mint: evidence.mint,
    symbol: evidence.symbol ?? "Token",
    name: evidence.name ?? evidence.symbol ?? "Token",
    poolAddress: evidence.primaryPool?.address ?? null,
    tokenSide: evidence.primaryPool?.tokenSide ?? "base",
    status: "open",
    openedAt: now.toISOString(),
    lastCheckedAt: now.toISOString(),
    lastClosedCandleTs: Math.floor(now.getTime() / 900_000) * 900,
    lastPriceUsd: plan.entryPrice,
    unrealizedPnlUsd,
    totalPnlUsd: unrealizedPnlUsd,
    totalR: plan.riskBudgetUsd ? unrealizedPnlUsd / plan.riskBudgetUsd : null,
    entryPrice: fillPrice,
    plannedEntryPrice: plan.entryPrice,
    sizeUsd: plan.sizeUsd,
    quantity: plan.sizeUsd / fillPrice,
    remainingFraction: 1,
    stopPrice: plan.stopPrice,
    tp1Price: plan.tp1Price,
    tp2Price: plan.tp2Price,
    breakEvenPrice: plan.breakEvenPrice,
    riskBudgetUsd: plan.riskBudgetUsd,
    roughImpactPct: plan.roughImpactPct,
    entryLiquidityUsd: evidence.effectiveLiquidityUsd,
    peakPrice: fillPrice,
    tp1Taken: false,
    realizedPnlUsd: 0,
    events: [{ at: now.toISOString(), type: "opened", price: fillPrice }],
    timeStopHours: plan.timeStopHours,
  };
}

export function createWatchTrigger({ evidence, pilot, now = new Date() }) {
  if (!pilot?.plan || pilot.action !== "wait") return null;
  return {
    id: `${evidence.mint}-watch-${now.getTime()}`,
    mint: evidence.mint,
    symbol: evidence.symbol ?? "Token",
    name: evidence.name ?? evidence.symbol ?? "Token",
    poolAddress: evidence.primaryPool?.address ?? null,
    tokenSide: evidence.primaryPool?.tokenSide ?? "base",
    status: "watching",
    createdAt: now.toISOString(),
    expiresAt: new Date(now.getTime() + pilot.plan.triggerExpiryHours * 3_600_000).toISOString(),
    triggerPrice: pilot.plan.entryMaxPrice,
    plan: pilot.plan,
    score: pilot.score,
  };
}

function exitFill(price, position, emergency = false) {
  const penaltyPct = emergency
    ? position.roughImpactPct * 2 + 1.5
    : position.roughImpactPct + 0.3;
  return price * (1 - penaltyPct / 100);
}

function closeFraction(position, fraction, rawPrice, at, type, emergency = false) {
  const fillPrice = exitFill(rawPrice, position, emergency);
  const quantity = position.quantity * fraction;
  const pnl = computeTradePnl({ quantity, entryPrice: position.entryPrice, exitPrice: fillPrice })?.pnlUsd ?? 0;
  position.realizedPnlUsd += pnl;
  position.remainingFraction = Math.max(0, position.remainingFraction - fraction);
  position.events.push({ at, type, price: fillPrice, fraction, pnlUsd: pnl });
  if (position.remainingFraction <= 0.000001) {
    position.status = "closed";
    position.closedAt = at;
    position.exitReason = type;
    position.finalPnlUsd = position.realizedPnlUsd;
    position.finalR = position.riskBudgetUsd
      ? position.finalPnlUsd / position.riskBudgetUsd
      : null;
  }
  return position;
}

export function closePaperPosition(position, priceUsd, now = new Date()) {
  const next = structuredClone(position);
  if (next.status !== "open" || !Number.isFinite(priceUsd) || priceUsd <= 0) return next;
  closeFraction(next, next.remainingFraction, priceUsd, now.toISOString(), "manual-close", false);
  next.lastCheckedAt = now.toISOString();
  next.lastPriceUsd = priceUsd;
  next.unrealizedPnlUsd = 0;
  next.totalPnlUsd = next.realizedPnlUsd;
  next.totalR = next.riskBudgetUsd ? next.totalPnlUsd / next.riskBudgetUsd : null;
  return next;
}

export function evaluatePaperPosition(position, snapshot, candles = []) {
  const next = structuredClone(position);
  if (next.status !== "open") return next;
  const now = snapshot?.fetchedAt ? new Date(snapshot.fetchedAt) : new Date();
  const openedAt = new Date(next.openedAt).getTime();
  if (!Number.isFinite(next.lastClosedCandleTs)) {
    const lastCheckedAt = new Date(next.lastCheckedAt).getTime();
    next.lastClosedCandleTs = Number.isFinite(lastCheckedAt)
      ? Math.floor(lastCheckedAt / 900_000) * 900 - 900
      : Math.floor(openedAt / 900_000) * 900;
  }
  const relevantCandles = candles
    .filter((candle) =>
      candle.timestamp > next.lastClosedCandleTs &&
      (candle.timestamp + 900) * 1000 <= now.getTime() &&
      candle.timestamp * 1000 >= openedAt,
    )
    .sort((a, b) => a.timestamp - b.timestamp);

  for (const candle of relevantCandles) {
    if (next.status !== "open") break;
    const at = new Date((candle.timestamp + 900) * 1000).toISOString();
    next.lastClosedCandleTs = candle.timestamp;
    next.peakPrice = Math.max(next.peakPrice, candle.high);
    if (next.tp1Taken) {
      next.stopPrice = Math.max(next.stopPrice, next.peakPrice * 0.88);
    }
    if (candle.low <= next.stopPrice) {
      const reason = next.tp1Taken
        ? next.stopPrice > next.breakEvenPrice ? "trailing-stop" : "break-even-stop"
        : "stop-loss";
      closeFraction(
        next,
        next.remainingFraction,
        Math.min(candle.open, next.stopPrice),
        at,
        reason,
        true,
      );
      break;
    }
    if (!next.tp1Taken && candle.high >= next.tp1Price) {
      closeFraction(next, 0.5, next.tp1Price, at, "tp1", false);
      next.tp1Taken = true;
      next.stopPrice = Math.max(next.stopPrice, next.breakEvenPrice, next.peakPrice * 0.88);
      if (candle.low <= next.stopPrice) {
        closeFraction(
          next,
          next.remainingFraction,
          Math.min(candle.open, next.stopPrice),
          at,
          next.stopPrice > next.breakEvenPrice ? "trailing-stop" : "break-even-stop",
          true,
        );
        break;
      }
    }
    if (next.status === "open" && candle.high >= next.tp2Price) {
      closeFraction(next, next.remainingFraction, next.tp2Price, at, "tp2", false);
      break;
    }
  }

  if (next.status === "open" && Number.isFinite(snapshot?.priceUsd) && snapshot.priceUsd > 0) {
    const price = snapshot.priceUsd;
    next.peakPrice = Math.max(next.peakPrice, price);
    if (next.tp1Taken) {
      next.stopPrice = Math.max(next.stopPrice, next.peakPrice * 0.88);
    }
    const liquidityDropPct =
      next.entryLiquidityUsd > 0 && Number.isFinite(snapshot.liquidityUsd)
        ? ((snapshot.liquidityUsd - next.entryLiquidityUsd) / next.entryLiquidityUsd) * 100
        : null;
    if (
      (liquidityDropPct !== null && liquidityDropPct <= -25) ||
      ((snapshot.recentSellVolumeSharePct ?? 0) >= 80 && price < next.entryPrice * 0.92)
    ) {
      closeFraction(next, next.remainingFraction, price, now.toISOString(), "emergency-exit", true);
    } else if (price <= next.stopPrice) {
      const reason = next.tp1Taken
        ? next.stopPrice > next.breakEvenPrice ? "trailing-stop" : "break-even-stop"
        : "stop-loss";
      closeFraction(next, next.remainingFraction, Math.min(price, next.stopPrice), now.toISOString(), reason, true);
    } else if (!next.tp1Taken && price >= next.tp1Price) {
      closeFraction(next, 0.5, next.tp1Price, now.toISOString(), "tp1", false);
      next.tp1Taken = true;
      next.stopPrice = Math.max(next.stopPrice, next.breakEvenPrice, next.peakPrice * 0.88);
      if (price >= next.tp2Price) {
        closeFraction(next, next.remainingFraction, next.tp2Price, now.toISOString(), "tp2", false);
      }
    } else if (price >= next.tp2Price) {
      closeFraction(next, next.remainingFraction, next.tp2Price, now.toISOString(), "tp2", false);
    }
  }

  if (next.status === "open" && Number.isFinite(snapshot?.priceUsd) && snapshot.priceUsd > 0) {
    const ageHours = (now.getTime() - openedAt) / 3_600_000;
    const price = snapshot.priceUsd;
    const unrealizedR = next.riskBudgetUsd
      ? ((price - next.entryPrice) / next.entryPrice * next.sizeUsd * next.remainingFraction + next.realizedPnlUsd) / next.riskBudgetUsd
      : 0;
    if (ageHours >= next.timeStopHours && unrealizedR > -0.5 && unrealizedR < 0.5) {
      closeFraction(next, next.remainingFraction, price, now.toISOString(), "time-stop", true);
    }
  }

  next.lastCheckedAt = now.toISOString();
  next.lastPriceUsd = snapshot?.priceUsd ?? next.lastPriceUsd ?? null;
  next.unrealizedPnlUsd = next.status === "open" && next.lastPriceUsd
    ? computeTradePnl({ quantity: next.quantity * next.remainingFraction, entryPrice: next.entryPrice, exitPrice: next.lastPriceUsd })?.pnlUsd ?? 0
    : 0;
  next.totalPnlUsd = next.realizedPnlUsd + next.unrealizedPnlUsd;
  next.totalR = next.riskBudgetUsd ? next.totalPnlUsd / next.riskBudgetUsd : null;
  return next;
}

export function evaluateWatchTrigger(trigger, priceUsd, now = new Date(), candles = []) {
  const next = structuredClone(trigger);
  if (next.status !== "watching") return next;
  const createdAt = new Date(next.createdAt).getTime();
  const expiresAt = new Date(next.expiresAt).getTime();
  const hitCandle = candles
    .filter((candle) =>
      candle.timestamp * 1000 >= createdAt &&
      candle.timestamp * 1000 <= expiresAt &&
      candle.low <= next.triggerPrice,
    )
    .sort((a, b) => a.timestamp - b.timestamp)[0];
  if (hitCandle) {
    next.status = "triggered";
    next.triggeredAt = new Date(hitCandle.timestamp * 1000).toISOString();
    next.triggeredPrice = Math.min(hitCandle.open, next.triggerPrice);
  } else if (now.getTime() > expiresAt) {
    next.status = "expired";
  } else if (Number.isFinite(priceUsd) && priceUsd > 0 && priceUsd <= next.triggerPrice) {
    next.status = "triggered";
    next.triggeredAt = now.toISOString();
    next.triggeredPrice = priceUsd;
  }
  return next;
}

export function journalStats(positions) {
  const closed = positions.filter((position) => position.status === "closed");
  const wins = closed.filter((position) => (position.finalPnlUsd ?? 0) > 0).length;
  const totalPnlUsd = closed.reduce((sum, position) => sum + (position.finalPnlUsd ?? 0), 0);
  const totalR = closed.reduce((sum, position) => sum + (position.finalR ?? 0), 0);
  let peakR = 0;
  let runningR = 0;
  let maxDrawdownR = 0;
  for (const position of [...closed].sort((a, b) => String(a.closedAt).localeCompare(String(b.closedAt)))) {
    runningR += position.finalR ?? 0;
    peakR = Math.max(peakR, runningR);
    maxDrawdownR = Math.max(maxDrawdownR, peakR - runningR);
  }
  const exitReasons = {};
  for (const position of closed) {
    exitReasons[position.exitReason ?? "unknown"] =
      (exitReasons[position.exitReason ?? "unknown"] ?? 0) + 1;
  }
  return {
    closedCount: closed.length,
    wins,
    losses: closed.length - wins,
    winRatePct: closed.length ? (wins / closed.length) * 100 : null,
    totalPnlUsd,
    totalR,
    expectancyR: closed.length ? totalR / closed.length : null,
    maxDrawdownR,
    worstR: closed.length ? Math.min(...closed.map((position) => position.finalR ?? 0)) : null,
    exitReasons,
  };
}

export function computeTradePnl({ quantity, entryPrice, exitPrice, riskBudgetUsd = null }) {
  if (![quantity, entryPrice, exitPrice].every(Number.isFinite)) return null;
  const pnlUsd = quantity * (exitPrice - entryPrice);
  return { pnlUsd, r: riskBudgetUsd ? pnlUsd / riskBudgetUsd : null };
}

export function replayDecision(snapshot) {
  if (!snapshot?.evidence || !snapshot?.evaluation || !snapshot?.market) return null;
  return evaluatePilot({
    evidence: snapshot.evidence,
    evaluation: snapshot.evaluation,
    market: snapshot.market,
    equityUsd: snapshot.equityUsd ?? 1000,
    riskPct: snapshot.riskPct ?? 1.5,
    now: new Date(snapshot.fetchedAt),
  });
}
