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
const button = document.querySelector("#analyze-button");
const status = document.querySelector("#data-status");
const errorBox = document.querySelector("#error");
const result = document.querySelector("#result");
const loading = document.querySelector("#loading");
const toast = document.querySelector("#toast");

let current = null;
let currentCapital = 500;
let analyzeController = null;
let toastTimer = null;

const initialParams = new URLSearchParams(window.location.search);
if (initialParams.get("mint")) mintInput.value = initialParams.get("mint");
if (initialParams.get("capital")) currentCapital = Number(initialParams.get("capital")) || 500;

function money(value, compact = false) {
  if (value === null || value === undefined || !Number.isFinite(value)) return "Unavailable";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    notation: compact && Math.abs(value) >= 100_000 ? "compact" : "standard",
    maximumFractionDigits: Math.abs(value) >= 1000 ? 0 : 2,
  }).format(value);
}

function price(value) {
  if (value === null || value === undefined || !Number.isFinite(value)) return "Unavailable";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumSignificantDigits: 4,
  }).format(value);
}

function percent(value) {
  return value === null || value === undefined || !Number.isFinite(value)
    ? "Unavailable"
    : `${value.toFixed(2)}%`;
}

function ratio(value) {
  return value === null || value === undefined || !Number.isFinite(value)
    ? "Unavailable"
    : `${value.toFixed(2)}×`;
}

function age(value) {
  if (value === null || value === undefined || !Number.isFinite(value)) return "Unavailable";
  if (value < 48) return `${value.toFixed(1)} hours`;
  if (value < 24 * 365) return `${(value / 24).toFixed(1)} days`;
  return `${(value / (24 * 365)).toFixed(1)} years`;
}

function shortAddress(value) {
  if (!value) return "None observed";
  return value.length > 18 ? `${value.slice(0, 8)}…${value.slice(-8)}` : value;
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function setDefinitionList(selector, rows) {
  const list = document.querySelector(selector);
  list.replaceChildren(
    ...rows.map(([label, value]) => {
      const row = el("div");
      row.append(el("dt", "", label), el("dd", "", value));
      return row;
    }),
  );
}

function showToast(message) {
  toast.textContent = message;
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.hidden = true; }, 2200);
}

async function copyText(text, message) {
  try {
    await navigator.clipboard.writeText(text);
    showToast(message);
  } catch {
    showToast("Copy failed — select and copy manually.");
  }
}

function syncUrl() {
  const params = new URLSearchParams({
    mint: mintInput.value.trim(),
    capital: String(Math.round(currentCapital)),
  });
  window.history.replaceState(null, "", `${window.location.pathname}?${params}`);
}

function capitalToSlider(capital) {
  const min = Math.log10(10);
  const max = Math.log10(1_000_000);
  const clamped = Math.max(10, Math.min(1_000_000, capital));
  return Math.round(((Math.log10(clamped) - min) / (max - min)) * 1000);
}

function sliderToCapital(value) {
  const min = Math.log10(10);
  const max = Math.log10(1_000_000);
  return Math.round(10 ** (min + (Number(value) / 1000) * (max - min)));
}

function syncCapital(value, source) {
  const capital = Math.max(1, Math.min(10_000_000, Number(value) || 1));
  currentCapital = capital;
  if (source !== "input") capitalInput.value = Math.round(capital);
  if (source !== "slider") slider.value = capitalToSlider(capital);
  syncUrl();
  render();
}

function verdictCopy(verdict, evaluation) {
  if (verdict === "consider") {
    return "No avoid or caution rule triggered at this size. That means the size fits the formula — not that the token is safe.";
  }
  if (verdict === "caution") {
    return "The gate found caution flags. Reduce size, wait for better evidence, or accept the flagged risk deliberately.";
  }
  if (verdict === "avoid") {
    return "A hard gate or extreme sizing rule triggered. Do not treat a smaller size as automatically fixing every flag.";
  }
  return "This is a reference asset, shown to explain issuer authority and market context rather than long-tail risk.";
}

function bindingArithmetic(evidence, evaluation) {
  if (evaluation.suggestedMaxUsd === 0) return "Effective liquidity is below the $10,000 minimum.";
  if (evaluation.liquidityCapUsd === null || evaluation.volumeCapUsd === null) {
    return "Insufficient liquidity or volume evidence to calculate a cap.";
  }
  const liquidityText = `1% × ${money(evidence.effectiveLiquidityUsd)} = ${money(evaluation.liquidityCapUsd)}`;
  const volumeText = `5% × ${money(evidence.volumeH24Usd)} = ${money(evaluation.volumeCapUsd)}`;
  const base = evaluation.liquidityCapUsd <= evaluation.volumeCapUsd
    ? `Capped by liquidity: ${liquidityText} (volume cap ${money(evaluation.volumeCapUsd)}).`
    : `Capped by volume: ${volumeText} (liquidity cap ${money(evaluation.liquidityCapUsd)}).`;
  return evaluation.youngPoolHalved
    ? `${base} Then halved for young returned pools → ${money(evaluation.suggestedMaxUsd)}.`
    : base;
}

function authorityState(evidence) {
  const rpc = evidence.solanaRpc;
  if (rpc && !rpc.error && rpc.exists === true && rpc.accountType === "mint") {
    return rpc.mintAuthority || rpc.freezeAuthority ? "active" : "none";
  }
  const values = [evidence.mintAuthority, evidence.freezeAuthority].map((value) =>
    typeof value === "string" ? value.toLowerCase() : value,
  );
  if (values.includes("yes") || values.includes(true)) return "active";
  if (values.every((value) => value === "no" || value === false)) return "none";
  return "unknown";
}

function renderChecklist(evidence, evaluation) {
  const authority = authorityState(evidence);
  const isReference = evaluation.verdict === "reference";
  const honeypot = String(evidence.honeypot ?? "unknown").toLowerCase();
  const top10 = evidence.holderDistribution.top10;
  const dev = evidence.developerHoldingPercentage;
  const rows = [
    ["group", "Hard gates"],
    [
      evidence.solanaRpc?.exists === true && evidence.solanaRpc?.accountType === "mint"
        ? "pass"
        : evidence.solanaRpc?.error
          ? "unknown"
          : "fail",
      "Mint account",
      evidence.solanaRpc?.error ? "RPC unavailable" : evidence.solanaRpc?.exists ? "Confirmed" : "Not confirmed",
    ],
    [
      evidence.effectiveLiquidityUsd === null
        ? "unknown"
        : evidence.effectiveLiquidityUsd >= 10_000
          ? "pass"
          : "fail",
      "Liquidity floor",
      money(evidence.effectiveLiquidityUsd, true),
    ],
    [
      isReference ? "unknown" : authority === "none" ? "pass" : authority === "active" ? "fail" : "unknown",
      "Mint / freeze authority",
      isReference ? "Issuer-controlled" : authority === "none" ? "None observed" : authority,
    ],
    [
      honeypot === "true" ? "fail" : honeypot === "false" ? "pass" : "unknown",
      "Honeypot check",
      honeypot === "unknown" ? "Unverified" : honeypot,
    ],
    [
      dev === null ? "unknown" : dev > 15 ? "fail" : dev >= 5 ? "warn" : "pass",
      "Developer holding",
      percent(dev),
    ],
    ["group", "Context signals"],
    [
      evaluation.capitalMultiple === null
        ? "unknown"
        : evaluation.capitalMultiple <= 1
          ? "pass"
          : evaluation.capitalMultiple <= 3
            ? "warn"
            : "fail",
      "Planned size vs cap",
      ratio(evaluation.capitalMultiple),
    ],
    [
      top10 === null || top10 === 0 ? "unknown" : top10 > 50 ? "warn" : "pass",
      "Top 10 concentration",
      percent(top10),
    ],
    [
      evidence.unlabeledMaxHolder === null
        ? "unknown"
        : evidence.unlabeledMaxHolder > 15
          ? "warn"
          : "pass",
      "Largest unlabeled holder",
      percent(evidence.unlabeledMaxHolder),
    ],
    [
      evidence.oldestReturnedPoolAgeHours === null
        ? "unknown"
        : evidence.oldestReturnedPoolAgeHours < 24 * 7
          ? "warn"
          : "pass",
      "Oldest returned pool",
      age(evidence.oldestReturnedPoolAgeHours),
    ],
    [
      evaluation.vlToken === null
        ? "unknown"
        : evaluation.vlToken > 25 || evaluation.vlToken < 0.05
          ? "warn"
          : "pass",
      "Volume / liquidity",
      ratio(evaluation.vlToken),
    ],
  ];

  const icons = { pass: "✓", warn: "!", fail: "×", unknown: "?" };
  document.querySelector("#risk-checklist").replaceChildren(
    ...rows.map((row) => {
      if (row[0] === "group") return el("div", "check-group", row[1]);
      const [state, label, detail] = row;
      const node = el("div", `check-row ${state}`);
      node.append(
        el("span", "check-icon", icons[state]),
        el("span", "check-label", label),
        el("span", "check-detail", detail),
      );
      return node;
    }),
  );
}

function renderCapBars(evidence, evaluation) {
  const rows = [
    ["Liquidity cap · 1% effective liquidity", evaluation.liquidityCapUsd, evaluation.liquidityCapUsd <= evaluation.volumeCapUsd ? "binding" : ""],
    ["Volume cap · 5% 24h volume", evaluation.volumeCapUsd, evaluation.volumeCapUsd < evaluation.liquidityCapUsd ? "binding" : ""],
    ["Suggested maximum", evaluation.suggestedMaxUsd, "suggested"],
    ["Your planned capital", currentCapital, "planned"],
  ];
  const max = Math.max(...rows.map((row) => row[1] || 0), 1);
  document.querySelector("#cap-bars").replaceChildren(
    ...rows.map(([label, value, className]) => {
      const row = el("div", "cap-row");
      const head = el("div", "cap-row-head");
      head.append(el("span", "", label), el("strong", "", money(value)));
      const track = el("div", "bar-track");
      const fill = el("div", `bar-fill ${className}`);
      fill.style.width = `${value ? Math.max(2, (Math.log10(value + 1) / Math.log10(max + 1)) * 100) : 0}%`;
      track.append(fill);
      row.append(head, track);
      return row;
    }),
  );
}

function renderHolders(evidence) {
  const distribution = evidence.holderDistribution;
  const segments = [
    ["top10", "Top 10", distribution.top10, "#ff6b61"],
    ["next10", "11–20", distribution.next10, "#f5b84b"],
    ["next20", "21–40", distribution.next20, "#7c8da6"],
    ["rest", "Rest", distribution.rest, "#35d07f"],
  ];
  const bar = document.querySelector("#holder-bar");
  bar.replaceChildren(
    ...segments.map(([key, label, value]) => {
      const segment = el("div", `holder-segment ${key}`);
      segment.style.width = `${Math.max(0, Math.min(100, value || 0))}%`;
      segment.title = `${label}: ${percent(value)}`;
      return segment;
    }),
  );
  document.querySelector("#holder-legend").replaceChildren(
    ...segments.map(([, label, value, color]) => {
      const item = el("div");
      const dot = el("span", "legend-dot");
      dot.style.background = color;
      item.append(dot, document.createTextNode(`${label} · ${percent(value)}`));
      return item;
    }),
  );
  setDefinitionList("#holder-callouts", [
    ["Holder count", evidence.holderCount?.toLocaleString() || "Unavailable"],
    ["Largest unlabeled", percent(evidence.unlabeledMaxHolder)],
    ["Developer holding", percent(evidence.developerHoldingPercentage)],
  ]);
}

function table(headers, rows) {
  const wrap = el("div", "table-wrap");
  const tableNode = el("table");
  const thead = el("thead");
  const headRow = el("tr");
  headers.forEach((header) => headRow.append(el("th", "", header)));
  thead.append(headRow);
  const tbody = el("tbody");
  rows.forEach((cells) => {
    const row = el("tr");
    cells.forEach((cell) => {
      const td = el("td");
      if (cell instanceof Node) td.append(cell);
      else td.textContent = cell;
      row.append(td);
    });
    tbody.append(row);
  });
  tableNode.append(thead, tbody);
  wrap.append(tableNode);
  return wrap;
}

function explorerLink(address, label = "Solscan ↗") {
  if (!address) return "Unavailable";
  const link = el("a", "text-button", label);
  link.href = `https://solscan.io/account/${address}`;
  link.target = "_blank";
  link.rel = "noreferrer";
  return link;
}

function renderDrilldown(evidence, solana) {
  const poolsPanel = document.querySelector("#tab-pools");
  poolsPanel.replaceChildren(
    evidence.pools?.length
      ? table(
          ["Pool", "DEX", "Reserve", "24h volume", "Age", "24h price", "Link"],
          evidence.pools.map((pool) => [
            pool.name || "Unnamed pool",
            pool.dex || "Unavailable",
            money(pool.reserveUsd, true),
            money(pool.volumeH24Usd, true),
            age(pool.ageHours),
            pool.priceChangeH24 === null ? "Unavailable" : `${pool.priceChangeH24.toFixed(2)}%`,
            explorerLink(pool.address),
          ]),
        )
      : el("p", "muted", "No returned pools available."),
  );

  const holdersPanel = document.querySelector("#tab-holders");
  holdersPanel.replaceChildren(
    el(
      "p",
      "muted",
      "Unlabeled accounts may include DEX pool vaults or program-owned accounts; do not read every unlabeled holder as an insider wallet.",
    ),
    evidence.topHolders?.length
      ? table(
          ["Rank", "Holder", "Label", "Share", "Value", "Link"],
          evidence.topHolders.map((holder) => {
            const badge = el(
              "span",
              `badge ${holder.label ? "" : "unlabeled"}`,
              holder.label || "Unlabeled",
            );
            return [
              String(holder.rank),
              shortAddress(holder.address),
              badge,
              percent(holder.percentage),
              money(holder.valueUsd, true),
              explorerLink(holder.address),
            ];
          }),
        )
      : el("p", "muted", "No top-holder data available."),
  );

  setDefinitionList("#liquidity-evidence", [
    ["Effective liquidity", money(evidence.effectiveLiquidityUsd)],
    ["Token total reserve", money(evidence.totalReserveUsd)],
    ["Primary pool", evidence.primaryPool?.name || "Unavailable"],
    ["Primary pool reserve", money(evidence.primaryPool?.reserveUsd)],
    ["24h volume used", money(evidence.volumeH24Usd)],
    ["Volume / liquidity", ratio(evaluateRisk(evidence, currentCapital).vlToken)],
    ["Primary pool age", age(evidence.primaryPool?.ageHours)],
    ["Oldest returned pool", age(evidence.oldestReturnedPoolAgeHours)],
    ["Pools returned", String(evidence.poolCountReturned)],
  ]);
  setDefinitionList("#holder-evidence", [
    ["Holder count", evidence.holderCount?.toLocaleString() || "Unavailable"],
    ["Top 10 raw concentration", percent(evidence.holderDistribution.top10)],
    ["Largest unlabeled holder", percent(evidence.unlabeledMaxHolder)],
    ["Developer holding", percent(evidence.developerHoldingPercentage)],
    ["Mint authority (CoinGecko)", evidence.mintAuthority || "Unavailable"],
    ["Freeze authority (CoinGecko)", evidence.freezeAuthority || "Unavailable"],
    ["Honeypot", String(evidence.honeypot ?? "unknown")],
    ["GT Score (external, not in formula)", evidence.gtScore === null ? "Unavailable" : evidence.gtScore.toFixed(1)],
    ["Holder data updated", evidence.holderDistribution.lastUpdated || "Unavailable"],
  ]);
  setDefinitionList("#solana-evidence", [
    ["Mint account exists", solana.exists === null ? "Unavailable" : solana.exists ? "Yes" : "No"],
    ["Owner program", shortAddress(solana.ownerProgram)],
    ["Mint authority", solana.error ? "RPC unavailable" : shortAddress(solana.mintAuthority)],
    ["Freeze authority", solana.error ? "RPC unavailable" : shortAddress(solana.freezeAuthority)],
    ["Decimals", solana.decimals ?? "Unavailable"],
    ["Supply (raw)", solana.supply || "Unavailable"],
    ["Extensions", solana.extensions?.length ? solana.extensions.join(", ") : "None observed"],
    ["RPC slot", solana.slot?.toLocaleString() || "Unavailable"],
  ]);
  document.querySelector("#source-line").textContent =
    `${current.sources.coingecko}. Solana RPC: ${current.sources.solanaRpc}. Effective liquidity is the smaller of token-level total reserve and the largest returned pool reserve, so it can differ from total reserve when liquidity is fragmented or source figures disagree.`;
}

function updateFreshness() {
  if (!current) return;
  const fetchedAt = new Date(current.evidence.fetchedAt);
  const seconds = Math.max(0, Math.round((Date.now() - fetchedAt.getTime()) / 1000));
  const node = document.querySelector("#freshness");
  node.textContent = seconds < 75 ? `Live snapshot · ${seconds}s ago` : `Stale snapshot · ${seconds}s ago — refresh`;
  node.classList.toggle("stale", seconds >= 75);
}

function render() {
  if (!current) return;
  const evidence = current.evidence;
  const solana = current.solana;
  const evaluation = evaluateRisk(evidence, currentCapital);
  result.hidden = false;
  loading.hidden = true;

  document.querySelector("#token-avatar").textContent =
    (evidence.symbol || evidence.name || "?").slice(0, 2).toUpperCase();
  document.querySelector("#token-title").textContent =
    `${evidence.symbol || "Token"}${evidence.name && evidence.name !== evidence.symbol ? ` · ${evidence.name}` : ""}`;
  document.querySelector("#token-subtitle").textContent = evidence.mint;
  document.querySelector("#mint-explorer").href = `https://solscan.io/token/${evidence.mint}`;
  updateFreshness();

  setDefinitionList("#kpi-strip", [
    ["Price", price(evidence.priceUsd)],
    ["Market cap", money(evidence.marketCapUsd, true)],
    ["FDV", money(evidence.fdvUsd, true)],
    ["Effective liquidity", money(evidence.effectiveLiquidityUsd, true)],
    ["24h volume", money(evidence.volumeH24Usd, true)],
    ["Oldest returned pool", age(evidence.oldestReturnedPoolAgeHours)],
  ]);

  const card = document.querySelector("#verdict-card");
  card.className = `panel verdict-card ${evaluation.verdict}`;
  const badge = document.querySelector("#verdict-badge");
  badge.className = `verdict-badge ${evaluation.verdict}`;
  const labels = {
    consider: "Consider",
    caution: "Caution",
    avoid: "Avoid",
    reference: "Reference asset",
  };
  badge.textContent = labels[evaluation.verdict];
  document.querySelector("#verdict-title").textContent = labels[evaluation.verdict];
  document.querySelector("#verdict-icon").textContent = {
    consider: "✓",
    caution: "!",
    avoid: "×",
    reference: "i",
  }[evaluation.verdict];
  document.querySelector("#verdict-summary").textContent = verdictCopy(evaluation.verdict, evaluation);
  document.querySelector("#planned-capital").textContent = money(currentCapital);
  document.querySelector("#capital-multiple").textContent =
    evaluation.capitalMultiple === null
      ? "Multiple unavailable"
      : `${evaluation.capitalMultiple.toFixed(2)}× suggested maximum`;
  document.querySelector("#suggested-max").textContent = money(evaluation.suggestedMaxUsd);
  document.querySelector("#binding-constraint").textContent = bindingArithmetic(evidence, evaluation);
  document.querySelector("#size-pressure").textContent =
    evaluation.plannedPctEffectiveLiquidity === null
      ? "Unavailable"
      : `${evaluation.plannedPctEffectiveLiquidity.toFixed(2)}% of liquidity`;
  document.querySelector("#size-pressure-detail").textContent =
    evaluation.plannedPctVolume === null
      ? "Volume share unavailable"
      : `${evaluation.plannedPctVolume.toFixed(2)}% of 24h volume`;

  const fill = document.querySelector("#meter-fill");
  const multiple = evaluation.capitalMultiple;
  fill.className = `meter-fill ${evaluation.verdict}`;
  fill.style.width = multiple === null ? "0%" : `${Math.min(100, (multiple / 3) * 100)}%`;
  document.querySelector("#meter-caption").textContent =
    multiple === null
      ? "Capital pressure cannot be calculated from the available evidence."
      : multiple <= 1
        ? `Within the suggested maximum at ${multiple.toFixed(2)}× cap.`
        : `${multiple.toFixed(2)}× the suggested maximum${multiple > 3 ? " — meter capped at 3×" : ""}.`;

  const hardAvoid = evaluation.avoidReasons.some(
    (reason) => !reason.includes("more than 3x"),
  );
  const snap = document.querySelector("#snap-button");
  snap.disabled = !(
    evaluation.suggestedMaxUsd > 0 &&
    currentCapital > evaluation.suggestedMaxUsd &&
    !hardAvoid &&
    evaluation.verdict !== "reference"
  );
  snap.textContent = snap.disabled
    ? "Snap to suggested max"
    : `Snap to ${money(evaluation.suggestedMaxUsd)}`;
  document.querySelectorAll("[data-cap-multiple]").forEach((chip) => {
    chip.disabled = !(
      evaluation.suggestedMaxUsd > 0 &&
      !hardAvoid &&
      evaluation.verdict !== "reference"
    );
  });

  const reasonRows = [
    ...evaluation.avoidReasons.map((text) => ["avoid", "Avoid", text]),
    ...evaluation.cautionReasons.map((text) => ["caution", "Caution", text]),
    ...evaluation.notes.map((text) => ["note", "Data note", text]),
  ];
  if (!reasonRows.length) {
    reasonRows.push(["note", "Result", "No avoid or caution rule triggered at this capital size."]);
  }
  document.querySelector("#reasons").replaceChildren(
    ...reasonRows.map(([kind, label, text]) => {
      const row = el("div", `reason ${kind}`);
      row.append(el("strong", "", `${label}: `), document.createTextNode(text));
      return row;
    }),
  );

  renderChecklist(evidence, evaluation);
  renderCapBars(evidence, evaluation);
  renderHolders(evidence);
  renderDrilldown(evidence, solana);
}

function saveRecent(evidence) {
  try {
    const key = "long-tail-risk-gate-recent";
    const previous = JSON.parse(localStorage.getItem(key) || "[]");
    const next = [
      { mint: evidence.mint, label: evidence.symbol || evidence.name || shortAddress(evidence.mint) },
      ...previous.filter((item) => item.mint !== evidence.mint),
    ].slice(0, 4);
    localStorage.setItem(key, JSON.stringify(next));
    renderRecent(next);
  } catch {}
}

function renderRecent(items = null) {
  let recent = items;
  if (!recent) {
    try { recent = JSON.parse(localStorage.getItem("long-tail-risk-gate-recent") || "[]"); }
    catch { recent = []; }
  }
  const container = document.querySelector("#recent-checks");
  container.replaceChildren(
    ...(recent.length ? [el("span", "muted", "Recent:")] : []),
    ...recent.map((item) => {
      const buttonNode = el("button", "", item.label);
      buttonNode.type = "button";
      buttonNode.title = item.mint;
      buttonNode.addEventListener("click", () => {
        mintInput.value = item.mint;
        analyze();
      });
      return buttonNode;
    }),
  );
}

async function analyze() {
  analyzeController?.abort();
  analyzeController = new AbortController();
  const controller = analyzeController;
  errorBox.hidden = true;
  button.disabled = true;
  document.querySelectorAll("[data-preset]").forEach((item) => { item.disabled = true; });
  status.textContent = "Loading live data…";
  if (!current) loading.hidden = false;
  syncUrl();
  try {
    const params = new URLSearchParams({
      mint: mintInput.value.trim(),
      capital: String(Math.round(currentCapital)),
    });
    const response = await fetch(`/api/analyze?${params}`, { signal: controller.signal });
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.error || "Analysis failed.");
    current = payload;
    status.textContent = "Live data loaded";
    render();
    saveRecent(payload.evidence);
  } catch (error) {
    if (error?.name === "AbortError") return;
    status.textContent = "Needs attention";
    errorBox.textContent = error instanceof Error ? error.message : "Analysis failed.";
    errorBox.hidden = false;
    loading.hidden = true;
  } finally {
    if (analyzeController === controller) {
      button.disabled = false;
      document.querySelectorAll("[data-preset]").forEach((item) => { item.disabled = false; });
    }
  }
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  analyze();
});
capitalInput.addEventListener("input", () => syncCapital(capitalInput.value, "input"));
slider.addEventListener("input", () => syncCapital(sliderToCapital(slider.value), "slider"));
document.querySelectorAll("[data-preset]").forEach((presetButton) => {
  presetButton.addEventListener("click", () => {
    mintInput.value = presets[presetButton.dataset.preset];
    analyze();
  });
});
document.querySelectorAll("[data-capital]").forEach((chip) => {
  chip.addEventListener("click", () => syncCapital(Number(chip.dataset.capital), "chip"));
});
document.querySelectorAll("[data-cap-multiple]").forEach((chip) => {
  chip.addEventListener("click", () => {
    if (!current) return;
    const evaluation = evaluateRisk(current.evidence, currentCapital);
    if (evaluation.suggestedMaxUsd > 0) {
      syncCapital(evaluation.suggestedMaxUsd * Number(chip.dataset.capMultiple), "chip");
    }
  });
});
document.querySelector("#snap-button").addEventListener("click", () => {
  if (!current) return;
  const evaluation = evaluateRisk(current.evidence, currentCapital);
  if (evaluation.suggestedMaxUsd > 0) syncCapital(evaluation.suggestedMaxUsd, "chip");
});
document.querySelector("#refresh-button").addEventListener("click", analyze);
document.querySelector("#paste-button").addEventListener("click", async () => {
  try {
    mintInput.value = (await navigator.clipboard.readText()).trim();
    mintInput.focus();
  } catch {
    showToast("Clipboard paste was blocked by the browser.");
  }
});
document.querySelector("#copy-mint").addEventListener("click", () => {
  if (current) copyText(current.evidence.mint, "Mint copied.");
});
document.querySelector("#copy-share").addEventListener("click", () => {
  syncUrl();
  copyText(window.location.href, "Share URL copied.");
});
document.querySelector("#copy-brief").addEventListener("click", () => {
  if (!current) return;
  const evidence = current.evidence;
  const evaluation = evaluateRisk(evidence, currentCapital);
  const flags = [...evaluation.avoidReasons, ...evaluation.cautionReasons].join(" ") || "No avoid/caution flags.";
  copyText(
    [
      `Long Tail Risk Gate — ${evidence.symbol || "Token"} (${evidence.name || "Unknown"})`,
      `Verdict: ${evaluation.verdict.toUpperCase()} · Planned ${money(currentCapital)} vs suggested max ${money(evaluation.suggestedMaxUsd)}`,
      `Binding constraint: ${bindingArithmetic(evidence, evaluation)}`,
      `Flags: ${flags}`,
      `Mint: ${evidence.mint}`,
      `Share: ${window.location.href}`,
    ].join("\n"),
    "Risk brief copied.",
  );
});
document.querySelectorAll("[data-tab]").forEach((tab) => {
  tab.addEventListener("click", () => {
    document.querySelectorAll("[data-tab]").forEach((item) => {
      item.setAttribute("aria-selected", String(item === tab));
    });
    ["pools", "holders", "audit"].forEach((name) => {
      document.querySelector(`#tab-${name}`).hidden = name !== tab.dataset.tab;
    });
  });
});

renderRecent();
syncCapital(currentCapital, "init");
analyze();
setInterval(updateFreshness, 15_000);
