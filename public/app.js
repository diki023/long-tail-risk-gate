import { evaluateRisk } from "./risk.js";

const presets = {
  bonk: "DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263",
  pippin: "Dfh5DzRgSvvCFDoYc2ciTkMrbDfRKybA4SoFbPmApump",
  ant: "ANTBTZQ1EUuTxUs3tfeampxdqTWPHmwyJmcWj4xoAyNe",
  usdc: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
};

const form = document.querySelector("#analyze-form");
const mintInput = document.querySelector("#mint");
const capitalInput = document.querySelector("#capital");
const slider = document.querySelector("#capital-slider");
const capitalOutput = document.querySelector("#capital-output");
const button = document.querySelector("#analyze-button");
const status = document.querySelector("#data-status");
const errorBox = document.querySelector("#error");
const result = document.querySelector("#result");

let current = null;
let currentCapital = 500;
let analyzeController = null;

function money(value) {
  if (value === null || value === undefined) return "Unknown";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: value >= 1000 ? 0 : 2,
  }).format(value);
}

function percent(value) {
  return value === null || value === undefined ? "Unknown" : `${value.toFixed(2)}%`;
}

function ratio(value) {
  return value === null || value === undefined ? "Unknown" : `${value.toFixed(2)}x`;
}

function age(value) {
  if (value === null || value === undefined) return "Unknown";
  if (value < 48) return `${value.toFixed(1)} hours`;
  return `${(value / 24).toFixed(1)} days`;
}

function shortAddress(value) {
  if (!value) return "None observed";
  return value.length > 18 ? `${value.slice(0, 8)}…${value.slice(-8)}` : value;
}

function setEvidence(selector, rows) {
  const list = document.querySelector(selector);
  list.replaceChildren(
    ...rows.map(([label, value]) => {
      const row = document.createElement("div");
      const term = document.createElement("dt");
      const detail = document.createElement("dd");
      term.textContent = label;
      detail.textContent = value;
      row.append(term, detail);
      return row;
    }),
  );
}

function render() {
  if (!current) return;
  const capital = currentCapital;
  const evaluation = evaluateRisk(current.evidence, capital);
  const evidence = current.evidence;
  const solana = current.solana;

  result.hidden = false;
  document.querySelector("#token-title").textContent =
    `${evidence.symbol || "Token"}${evidence.name ? ` · ${evidence.name}` : ""}`;
  document.querySelector("#token-subtitle").textContent =
    `${evidence.mint} · fetched ${new Date(evidence.fetchedAt).toLocaleString()}`;

  const badge = document.querySelector("#verdict-badge");
  badge.className = `verdict-badge ${evaluation.verdict}`;
  badge.textContent = {
    consider: "Consider",
    caution: "Caution",
    avoid: "Avoid",
    reference: "Reference asset",
  }[evaluation.verdict];

  document.querySelector("#suggested-max").textContent = money(evaluation.suggestedMaxUsd);
  document.querySelector("#binding-constraint").textContent =
    evaluation.bindingConstraint || "Insufficient data";
  document.querySelector("#planned-capital").textContent = money(capital);
  document.querySelector("#capital-multiple").textContent =
    evaluation.capitalMultiple === null
      ? "Multiple unavailable"
      : `${evaluation.capitalMultiple.toFixed(2)}x suggested maximum`;

  const reasons = document.querySelector("#reasons");
  const reasonRows = [
    ...evaluation.avoidReasons.map((text) => ["avoid", "Avoid", text]),
    ...evaluation.cautionReasons.map((text) => ["caution", "Caution", text]),
    ...evaluation.notes.map((text) => ["note", "Data note", text]),
  ];
  if (!reasonRows.length) {
    reasonRows.push([
      "note",
      "Result",
      "No avoid or caution rule triggered at this capital size. This is not a safety guarantee.",
    ]);
  }
  reasons.replaceChildren(
    ...reasonRows.map(([kind, label, text]) => {
      const row = document.createElement("div");
      row.className = `reason ${kind}`;
      const strong = document.createElement("strong");
      strong.textContent = `${label}: `;
      row.append(strong, document.createTextNode(text));
      return row;
    }),
  );

  setEvidence("#liquidity-evidence", [
    ["Effective liquidity", money(evidence.effectiveLiquidityUsd)],
    ["Token total reserve", money(evidence.totalReserveUsd)],
    ["Primary pool", evidence.primaryPool?.name || "Unknown"],
    ["Primary pool reserve", money(evidence.primaryPool?.reserveUsd)],
    ["24h volume used", money(evidence.volumeH24Usd)],
    ["Volume / liquidity", ratio(evaluation.vlToken)],
    ["Primary pool age", age(evidence.primaryPool?.ageHours)],
    ["Oldest returned pool", age(evidence.oldestReturnedPoolAgeHours)],
    ["Pools returned", String(evidence.poolCountReturned)],
  ]);

  setEvidence("#holder-evidence", [
    ["Holder count", evidence.holderCount?.toLocaleString() || "Unknown"],
    ["Top 10 raw concentration", percent(evidence.holderDistribution.top10)],
    ["Largest unlabeled holder", percent(evidence.unlabeledMaxHolder)],
    ["Developer holding", percent(evidence.developerHoldingPercentage)],
    ["Mint authority (CoinGecko)", evidence.mintAuthority || "Unknown"],
    ["Freeze authority (CoinGecko)", evidence.freezeAuthority || "Unknown"],
    ["Honeypot", String(evidence.honeypot ?? "Unknown")],
    ["GT Score", evidence.gtScore === null ? "Unknown" : evidence.gtScore.toFixed(1)],
    ["Holder data updated", evidence.holderDistribution.lastUpdated || "Unknown"],
  ]);

  setEvidence("#solana-evidence", [
    ["Mint account exists", solana.exists === null ? "Unknown" : solana.exists ? "Yes" : "No"],
    ["Owner program", shortAddress(solana.ownerProgram)],
    ["Mint authority", solana.error ? "RPC unavailable" : shortAddress(solana.mintAuthority)],
    ["Freeze authority", solana.error ? "RPC unavailable" : shortAddress(solana.freezeAuthority)],
    ["Decimals", solana.decimals ?? "Unknown"],
    ["Supply (raw)", solana.supply || "Unknown"],
    ["Extensions", solana.extensions?.length ? solana.extensions.join(", ") : "None observed"],
    ["RPC slot", solana.slot?.toLocaleString() || "Unknown"],
  ]);

  document.querySelector("#source-line").textContent =
    `${current.sources.coingecko}. Solana RPC: ${current.sources.solanaRpc}.`;
}

async function analyze() {
  analyzeController?.abort();
  analyzeController = new AbortController();
  const controller = analyzeController;
  errorBox.hidden = true;
  button.disabled = true;
  document.querySelectorAll("[data-preset]").forEach((item) => { item.disabled = true; });
  status.textContent = "Loading live data…";
  try {
    const params = new URLSearchParams({
      mint: mintInput.value.trim(),
      capital: currentCapital,
    });
    const response = await fetch(`/api/analyze?${params}`, { signal: controller.signal });
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.error || "Analysis failed.");
    current = payload;
    status.textContent = "Live data loaded";
    render();
  } catch (error) {
    if (error?.name === "AbortError") return;
    status.textContent = "Needs attention";
    errorBox.textContent = error instanceof Error ? error.message : "Analysis failed.";
    errorBox.hidden = false;
  } finally {
    if (analyzeController === controller) {
      button.disabled = false;
      document.querySelectorAll("[data-preset]").forEach((item) => { item.disabled = false; });
    }
  }
}

function syncCapital(value, source) {
  const capital = Math.max(1, Math.min(10_000_000, Number(value) || 1));
  currentCapital = capital;
  if (source !== "input") capitalInput.value = capital;
  if (source !== "slider") slider.value = Math.min(20_000, capital);
  capitalOutput.textContent = money(capital);
  render();
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  analyze();
});
capitalInput.addEventListener("input", () => syncCapital(capitalInput.value, "input"));
slider.addEventListener("input", () => syncCapital(slider.value, "slider"));
document.querySelectorAll("[data-preset]").forEach((presetButton) => {
  presetButton.addEventListener("click", () => {
    mintInput.value = presets[presetButton.dataset.preset];
    analyze();
  });
});

syncCapital(500, "init");
analyze();
