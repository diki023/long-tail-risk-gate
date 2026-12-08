import { readFile } from "node:fs/promises";
import { ema, computeTradePnl } from "../public/pilot.js";
const data = JSON.parse(await readFile(new URL("../data/backtest-v1.json", import.meta.url)));
const feeSlippagePct = 1.1;
const rows = data.cases.map((item) => {
  const closes = item.t0Candles.map((c) => c.close);
  const entry = closes.at(-1);
  const trendPass = entry > ema(closes, 20) && ema(closes, 20) > ema(closes, 50);
  const gross = computeTradePnl({ quantity: 100 / entry, entryPrice: entry, exitPrice: item.forwardOutcome.exitPriceUsd }).pnlUsd;
  const net = gross - 100 * feeSlippagePct / 100;
  return { symbol: item.symbol, trendPass, gross, net };
});
const summarize = (selected) => ({
  trades: selected.length,
  coveragePct: rows.length ? selected.length / rows.length * 100 : 0,
  netPnlUsd: selected.reduce((sum, row) => sum + row.net, 0),
  worstNetUsd: selected.length ? Math.min(...selected.map((row) => row.net)) : null,
});
console.log(JSON.stringify({ datasetVersion: data.datasetVersion, mode: data.mode, limitations: data.limitations, rows, buyAll: summarize(rows), candleTrendFilter: summarize(rows.filter((row) => row.trendPass)) }, null, 2));
