import {
  closePaperPosition,
  createPaperPosition,
  createWatchTrigger,
  evaluatePaperPosition,
  evaluatePilot,
  evaluateWatchTrigger,
  journalStats,
} from "./pilot.js?v=20261211-audit-fix";
import { evaluateRisk } from "./risk.js?v=20261211-audit-fix";

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

const strings = {
  id: {
    tagline: "Rencana trade, ukuran risiko, dan exit paper dalam satu loop.",
    beginner: "Pemula",
    intermediate: "Menengah",
    radar: "1 · Radar",
    plan: "2 · Rencana",
    positions: "3 · Pantauan Paper",
    journal: "4 · Jurnal",
    validation: "5 · Validasi",
    radarEyebrow: "Mulai dari risiko",
    radarTitle: "Pilih token, jangan kejar harga",
    equity: "Modal paper (USD)",
    risk: "Risiko per trade (%)",
    riskHelper: (equity, risk) => `Risiko maksimum yang direncanakan: ${money(equity * risk / 100)} per trade. Ukuran posisi dihitung dari jarak stop-loss, bukan asal nominal.`,
    mint: "Alamat mint token Solana",
    analyze: "Buat rencana trade",
    loading: "Memuat data CoinGecko…",
    popularTitle: "Radar token populer",
    popularNote: "Populer bukan berarti layak entry. Klik untuk membuat rencana.",
    refresh: "Perbarui",
    loopEyebrow: "Loop lengkap",
    loopTitle: "Dari radar sampai jurnal",
    loop: [
      ["Saring", "Likuiditas, holder, authority, dan flow abnormal dicek dulu."],
      ["Tunggu timing", "Harga terlalu naik menjadi WAIT, bukan dikejar."],
      ["Kunci rencana", "Ukuran, stop, target, dan time stop ditetapkan sebelum entry."],
      ["Catat hasil", "Exit paper dan jurnal dicatat dalam USD dan R."],
    ],
    guardrailsTitle: "Pagar risiko",
    guardrails: [
      "Maksimal 3 posisi paper terbuka.",
      "Batas rugi harian 4R menghentikan entry baru.",
      "Entry maksimum mencegah chase saat harga kabur.",
      "Fill paper dipotong slippage pesimistis.",
    ],
    planEmpty: "Belum ada rencana. Pilih token di Radar lalu buat rencana trade.",
    decision: "Keputusan",
    score: "Skor setup",
    armReady: "Aktifkan posisi paper",
    armWait: "Pantau pullback",
    blocked: "Trade diblokir",
    refreshPlan: "Perbarui data",
    planNote: "Paper saja. Rencana ini belum terbukti menghasilkan profit; threshold masih hipotesis sampai validasi forward selesai.",
    tradePlanEyebrow: "Rencana terkunci",
    tradePlanTitle: "Angka trade",
    diagnostics: "Diagnostik setup",
    chartNote: "Garis harga 15 menit dari CoinGecko. Garis horizontal: entry, stop, TP1, TP2.",
    evidenceTitle: "Bukti keamanan dan pasar",
    reasonsTitle: "Alasan utama",
    planTabs: { plan: "Ringkasan", evidence: "Bukti", holders: "Holder & Flow", pools: "Pool", chart: "Grafik & Diagnostik" },
    positionsEyebrow: "Monitoring paper",
    positionsTitle: "Pantauan simulasi paper",
    positionsNote: "Halaman ini memantau simulasi yang sudah kamu aktifkan. Posisi = simulasi beli yang sedang berjalan. Trigger = alarm harga, belum membeli. Bukan uang asli.",
    monitor: "Periksa sekarang",
    noPositions: "Halaman ini terisi otomatis setelah rencana paper diaktifkan. Kamu tidak mengisi apa pun di sini.",
    journalEyebrow: "Hasil tercatat",
    journalTitle: "Jurnal paper",
    clearJournal: "Hapus jurnal lokal",
    noJournal: "Jurnal terisi otomatis setelah posisi paper ditutup oleh target, stop-loss, batas waktu, atau penutupan manual. Trigger WAIT yang selesai juga dicatat di sini.",
    popularError: "Radar populer gagal dimuat. Tekan Perbarui untuk mencoba lagi.",
    closeNow: "Tutup sekarang",
    cancel: "Batalkan",
    inspect: "Lihat rencana",
    triggerLog: "Log trigger WAIT",
    pendingValidation: "Status: menunggu trade dan baseline pembanding yang sebanding.",
    validationEyebrow: "Bukti, bukan klaim",
    validationTitle: "Validasi melawan baseline",
    criteriaTitle: "Kriteria lolos",
    currentEvidence: "Bukti saat ini",
    footer: "Paper trading only. Threshold masih hipotesis sampai validasi forward membuktikannya.",
    actions: {
      ready: ["READY — rencana bisa diaktifkan", "Keamanan, timing, dan biaya lolos. Aktifkan hanya dengan ukuran dan exit yang sudah terkunci."],
      wait: ["WAIT — jangan entry sekarang", "Setup belum cukup bagus atau harga terlalu jauh. Pantau zona pullback, jangan FOMO."],
      skip: ["SKIP — lewati setup ini", "Token mungkin aman, tetapi timing, flow, atau data belum mendukung entry."],
      avoid: ["AVOID — trade diblokir", "Ada risiko struktural atau biaya keluar yang tidak layak diambil."],
      no_data: ["NO_DATA — tidak bisa dinilai", "Data inti hilang, basi, atau bertentangan. Sistem menolak memberi READY."],
    },
    detail: {
      holdersTitle: "Holder & konsentrasi",
      activityTitle: "Volume & aktivitas trading",
      poolsTitle: "Pool utama & pasar lain",
      primaryPoolScope: "Pool utama",
      holderCount: "Jumlah holder",
      largestUnlabeled: "Holder tanpa label terbesar",
      topHolders: "Holder terbesar",
      holderCaveat: "Dompet terbesar bisa berisi dana pool, bursa, kas proyek, atau kontrak. Konsentrasi bukan bukti bundle/insider.",
      bundleNotChecked: "Dompet terhubung/bundle: belum diperiksa — yang ditampilkan hanya konsentrasi dan pola transaksi.",
      controlsClean: "Kontrol token: tidak ada mint/freeze aktif terdeteksi",
      mintActive: "Mint authority aktif",
      freezeActive: "Freeze authority aktif",
      honeypot: "Peringatan sulit dijual",
      honeypotUnknown: "Kemampuan jual belum terverifikasi",
      extensions: "Ekstensi Token-2022",
      updated: "Data holder",
      volumeWindows: "Volume pool 1j / 6j / 24j",
      turnover: "Volume 24j / likuiditas",
      volumePace: "Pace volume 1j vs pola 24j",
      txBuySell: "Transaksi beli / jual 1j",
      walletsBuySell: "Dompet pembeli / penjual 1j",
      uniqueTraders: "Dompet trading unik 1j",
      txPerWallet: "Transaksi per dompet 1j",
      avgTrade: "Rata-rata transaksi 1j",
      buyUsdShare: "Porsi volume beli (sampel ≤1j)",
      outlierVolume: "Volume transaksi outlier",
      priceMove: "Perubahan harga 1j / 6j / 24j",
      activityCaveat: "Aktivitas bersifat deskriptif, bukan bukti bundle dan bukan prediksi pump. Dompet unik bukan orang unik.",
      noFlags: "Tidak ada flag pola transaksi mencolok.",
      flags: {
        "repeat-wallets": "Dompet berulang tinggi — bot/trader aktif mungkin mendominasi.",
        "micro-transactions": "Banyak transaksi sangat kecil — mungkin pola bump bot.",
        "high-turnover": "Volume sangat tinggi vs likuiditas — perputaran/wash volume mungkin terjadi.",
        "count-divergence": "Porsi transaksi beli dan dompet pembeli berbeda jauh — sedikit dompet mungkin memecah transaksi.",
      },
      reserve: "Reserve",
      age: "umur",
      primary: "utama",
      poolsFound: "pool ditemukan",
    },
    labels: {
      entry: "Entry",
      entryMax: "Entry maksimum",
      pullback: "Zona pullback",
      size: "Ukuran posisi",
      maxLoss: "Rugi maksimum rencana",
      stop: "Stop-loss",
      tp1: "Target 1 (+1,5R)",
      tp2: "Target 2 (+3R)",
      breakEven: "Break-even",
      cost: "Estimasi biaya round-trip",
      cap: "Batas kapasitas pool",
      price: "Harga sekarang",
      liquidity: "Likuiditas efektif",
      volume: "Volume 24 jam",
      poolAge: "Umur pool utama",
      top10: "Top 10 holder",
      dev: "Holder developer",
      launchpad: "Status launchpad",
      anomalous: "Volume abnormal",
      buyShare: "Porsi volume beli (sampel trade ≤1j)",
      candles: "Candle 15 menit",
      extension: "Lokasi entry",
      trend: "Tren",
      flow: "Flow",
      volumeHealth: "Kesehatan volume",
      closed: "Trade tertutup",
      winRate: "Win rate",
      expectancy: "Expectancy",
      totalPnl: "Total PnL paper",
      drawdown: "Drawdown maksimum",
      worst: "Trade terburuk",
      triggers: "Trigger WAIT selesai",
      last: "Harga terakhir",
      score: "Skor",
      expires: "Kedaluwarsa",
      quantity: "Perkiraan token diterima",
      riskBudget: "Budget risiko",
      targetProfit: "Target profit TP1 / TP2",
      timeStop: "Time stop",
      triggerExpiry: "Trigger kedaluwarsa",
      safetyVerdict: "Verdict keamanan",
      marketCap: "Market cap",
      fdv: "FDV",
      totalReserve: "Total reserve token",
      primaryReserve: "Reserve pool utama",
      liquidityCap: "Cap dari likuiditas 0,5%",
      volumeCap: "Cap dari volume 2%",
      ageHaircut: "Faktor umur pool",
      bindingCap: "Batas yang mengikat",
      recentMove: "Pergerakan terbaru",
      graduation: "Graduation launchpad",
      dataStatus: "Status data CoinGecko",
      nextCheck: "Yang perlu berubah / dicek lagi",
      opened: "Dibuka",
      remaining: "Sisa posisi",
      exitReason: "Alasan exit",
      lastChecked: "Terakhir diperiksa",
      sampleWarning: "Sampel kecil: jangan simpulkan edge dari sedikit trade.",
    },
  },
  en: {
    tagline: "Trade plan, risk sizing, and paper exits in one loop.",
    beginner: "Beginner",
    intermediate: "Intermediate",
    radar: "Radar",
    plan: "Plan",
    positions: "Paper Positions",
    journal: "Journal",
    validation: "Validation",
    radarEyebrow: "Start with risk",
    radarTitle: "Pick a token, do not chase price",
    equity: "Paper equity (USD)",
    risk: "Risk per trade (%)",
    riskHelper: (equity, risk) => `Planned maximum risk: ${money(equity * risk / 100)} per trade. Position size comes from stop distance, not a random nominal amount.`,
    mint: "Solana token mint address",
    analyze: "Build trade plan",
    loading: "Loading CoinGecko data…",
    popularTitle: "Popular token radar",
    popularNote: "Popular does not mean ready to enter. Tap to build a plan.",
    refresh: "Refresh",
    loopEyebrow: "Complete loop",
    loopTitle: "Radar to journal",
    loop: [
      ["Screen", "Liquidity, holders, authority, and anomalous flow are checked first."],
      ["Wait for timing", "Extended prices become WAIT, not a chase."],
      ["Lock the plan", "Size, stop, targets, and time stop are set before entry."],
      ["Log the result", "Paper exits and journal are recorded in USD and R."],
    ],
    guardrailsTitle: "Risk guardrails",
    guardrails: [
      "Maximum 3 open paper positions.",
      "A 4R daily loss limit pauses new entries.",
      "Entry maximum prevents chasing runaway prices.",
      "Paper fills include pessimistic slippage.",
    ],
    planEmpty: "No plan yet. Pick a token in Radar and build a trade plan.",
    decision: "Decision",
    score: "Setup score",
    armReady: "Arm paper position",
    armWait: "Watch pullback",
    blocked: "Trade blocked",
    refreshPlan: "Refresh data",
    planNote: "Paper only. This plan is not proven profitable; thresholds remain hypotheses until forward validation is complete.",
    tradePlanEyebrow: "Locked plan",
    tradePlanTitle: "Trade numbers",
    diagnostics: "Setup diagnostics",
    chartNote: "15-minute CoinGecko price line. Horizontal lines: entry, stop, TP1, TP2.",
    evidenceTitle: "Safety and market evidence",
    reasonsTitle: "Main reasons",
    planTabs: { plan: "Overview", evidence: "Evidence", holders: "Holders & Flow", pools: "Pools", chart: "Chart & Diagnostics" },
    positionsEyebrow: "Paper monitoring",
    positionsTitle: "Positions and triggers",
    positionsNote: "The app checks positions while open and catches up missed candles when reopened. This is paper simulation, not real-money execution.",
    monitor: "Check now",
    noPositions: "No positions or triggers yet. Build a READY/WAIT plan and arm it from the Plan page.",
    journalEyebrow: "Recorded outcomes",
    journalTitle: "Paper journal",
    clearJournal: "Clear local journal",
    noJournal: "No closed trades yet. The journal fills automatically after a paper position exits.",
    popularError: "Popular radar failed to load. Press Refresh to try again.",
    closeNow: "Close now",
    cancel: "Cancel",
    inspect: "Inspect plan",
    triggerLog: "WAIT trigger log",
    pendingValidation: "Status: pending trades and a comparable baseline.",
    validationEyebrow: "Evidence, not claims",
    validationTitle: "Validation against baselines",
    criteriaTitle: "Pass criteria",
    currentEvidence: "Current evidence",
    footer: "Paper trading only. Thresholds are hypotheses until forward validation proves them.",
    actions: {
      ready: ["READY — plan can be armed", "Safety, timing, and cost checks pass. Arm only with the locked size and exits."],
      wait: ["WAIT — do not enter now", "The setup is not good enough yet or price is too extended. Watch the pullback zone instead of FOMO buying."],
      skip: ["SKIP — pass on this setup", "The token may be safe, but timing, flow, or data does not support entry."],
      avoid: ["AVOID — trade blocked", "Structural risk or exit cost is not worth taking."],
      no_data: ["NO_DATA — cannot judge", "Core data is missing, stale, or conflicting. The system refuses READY."],
    },
    detail: {
      holdersTitle: "Holders & concentration",
      activityTitle: "Volume & trading activity",
      poolsTitle: "Primary and other pools",
      primaryPoolScope: "Primary pool",
      holderCount: "Holder count",
      largestUnlabeled: "Largest unlabeled holder",
      topHolders: "Largest holders",
      holderCaveat: "Largest wallets may hold pool funds, exchange balances, project treasury, or contracts. Concentration is not proof of a bundle/insider.",
      bundleNotChecked: "Linked/bundled wallets: not checked — showing concentration and trade-pattern signals only.",
      controlsClean: "Token controls: no active mint/freeze detected",
      mintActive: "Mint authority active",
      freezeActive: "Freeze authority active",
      honeypot: "Hard-to-sell warning",
      honeypotUnknown: "Sellability not verified",
      extensions: "Token-2022 extensions",
      updated: "Holder data",
      volumeWindows: "Pool volume 1h / 6h / 24h",
      turnover: "24h volume / liquidity",
      volumePace: "1h volume pace vs 24h pattern",
      txBuySell: "Buy / sell transactions 1h",
      walletsBuySell: "Buyer / seller wallets 1h",
      uniqueTraders: "Unique trading wallets 1h",
      txPerWallet: "Transactions per wallet 1h",
      avgTrade: "Average trade 1h",
      buyUsdShare: "Buy volume share (sample ≤1h)",
      outlierVolume: "Outlier trade volume",
      priceMove: "Price change 1h / 6h / 24h",
      activityCaveat: "Activity is descriptive, not bundle proof and not a pump prediction. Unique wallets are not unique people.",
      noFlags: "No standout trade-pattern flags.",
      flags: {
        "repeat-wallets": "Repeat-wallet flow is high — bots/active traders may dominate.",
        "micro-transactions": "Many tiny trades — possible bump-bot pattern.",
        "high-turnover": "Volume is very high versus liquidity — churn/wash volume is possible.",
        "count-divergence": "Buy transaction share and buyer wallet share diverge — a few wallets may be splitting trades.",
      },
      reserve: "Reserve",
      age: "age",
      primary: "primary",
      poolsFound: "pools found",
    },
    labels: {
      entry: "Entry",
      entryMax: "Entry maximum",
      pullback: "Pullback zone",
      size: "Position size",
      maxLoss: "Planned maximum loss",
      stop: "Stop-loss",
      tp1: "Target 1 (+1.5R)",
      tp2: "Target 2 (+3R)",
      breakEven: "Break-even",
      cost: "Estimated round-trip cost",
      cap: "Pool capacity cap",
      price: "Current price",
      liquidity: "Effective liquidity",
      volume: "24h volume",
      poolAge: "Primary pool age",
      top10: "Top 10 holders",
      dev: "Developer holding",
      launchpad: "Launchpad status",
      anomalous: "Anomalous volume",
      buyShare: "Buy volume share (trade sample ≤1h)",
      candles: "15m candles",
      extension: "Entry location",
      trend: "Trend",
      flow: "Flow",
      volumeHealth: "Volume health",
      closed: "Closed trades",
      winRate: "Win rate",
      expectancy: "Expectancy",
      totalPnl: "Total paper PnL",
      drawdown: "Maximum drawdown",
      worst: "Worst trade",
      triggers: "Finished WAIT triggers",
      last: "Last price",
      score: "Score",
      expires: "Expires",
      quantity: "Estimated tokens received",
      riskBudget: "Risk budget",
      targetProfit: "TP1 / TP2 target profit",
      timeStop: "Time stop",
      triggerExpiry: "Trigger expiry",
      safetyVerdict: "Safety verdict",
      marketCap: "Market cap",
      fdv: "FDV",
      totalReserve: "Token total reserve",
      primaryReserve: "Primary pool reserve",
      liquidityCap: "Liquidity cap 0.5%",
      volumeCap: "Volume cap 2%",
      ageHaircut: "Pool-age factor",
      bindingCap: "Binding cap",
      recentMove: "Recent move",
      graduation: "Launchpad graduation",
      dataStatus: "CoinGecko data status",
      nextCheck: "What must change / recheck",
      opened: "Opened",
      remaining: "Remaining position",
      exitReason: "Exit reason",
      lastChecked: "Last checked",
      sampleWarning: "Small sample: do not infer an edge from a few trades.",
    },
  },
};

let lang = localStorage.getItem("long-tail-pilot-lang") || "id";
let mode = localStorage.getItem("long-tail-pilot-mode") || "beginner";
let current = null;
let popularTokens = [];
let popularState = "loading";
let monitoring = false;
let planPanel = "plan";
let analyzeRequestId = 0;
let analyzeController = null;

const storage = {
  read(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key) || JSON.stringify(fallback)); }
    catch { return fallback; }
  },
  write(key, value) { localStorage.setItem(key, JSON.stringify(value)); },
};

let positions = storage.read("long-tail-pilot-positions", []);
let triggers = storage.read("long-tail-pilot-triggers", []);

function t() { return strings[lang]; }
function money(value) {
  if (!Number.isFinite(value)) return "—";
  return new Intl.NumberFormat("en-US", {
    style: "currency", currency: "USD", maximumFractionDigits: value >= 100 ? 0 : 2,
  }).format(value);
}
function compactMoney(value) {
  if (!Number.isFinite(value)) return "—";
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", notation: "compact", maximumFractionDigits: 1 }).format(value);
}
function price(value) {
  if (!Number.isFinite(value)) return "—";
  if (value >= 1) return `$${value.toFixed(4)}`;
  if (value >= 0.01) return `$${value.toFixed(6)}`;
  return `$${value.toPrecision(4)}`;
}
function pct(value, digits = 1) {
  return Number.isFinite(value) ? `${value.toFixed(digits)}%` : "—";
}
function signedMoney(value) {
  if (!Number.isFinite(value)) return "—";
  return `${value >= 0 ? "+" : "−"}${money(Math.abs(value))}`;
}
function signedR(value) {
  return Number.isFinite(value) ? `${value >= 0 ? "+" : ""}${value.toFixed(2)}R` : "—";
}
function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[char]));
}
function localizeEnum(value) {
  if (value === null || value === undefined || value === "") return "—";
  const labels = lang === "id" ? {
    consider: "Layak dipertimbangkan", caution: "Hati-hati", avoid: "Hindari", reference: "Aset referensi",
    graduated: "Sudah migrasi", bonding_curve: "Masih bonding curve", not_reported: "Tidak dilaporkan",
    sharp_drop: "Turun tajam", sharp_surge: "Naik tajam", whipsaw: "Naik-turun tajam", within_range: "Dalam batas wajar", none: "Tidak ekstrem", unknown: "Tidak diketahui",
    calm: "Tenang", active: "Aktif", fast: "Cepat", extreme: "Ekstrem",
    open: "Terbuka", closed: "Tertutup", watching: "Dipantau", cancelled: "Dibatalkan", expired: "Kedaluwarsa", triggered: "Terpicu", opened: "Dibuka",
    stop_loss: "Stop-loss", take_profit_1: "Target 1", take_profit_2: "Target 2", trailing_stop: "Trailing stop",
    time_stop: "Time stop", emergency_exit: "Exit darurat", manual_close: "Tutup manual",
  } : {
    consider: "Consider", caution: "Caution", avoid: "Avoid", reference: "Reference asset",
    graduated: "Graduated", bonding_curve: "Still on bonding curve", not_reported: "Not reported",
    sharp_drop: "Sharp drop", sharp_surge: "Sharp surge", whipsaw: "Sharp whipsaw", within_range: "Within range", none: "Not extreme", unknown: "Unknown",
    calm: "Calm", active: "Active", fast: "Fast", extreme: "Extreme",
    open: "Open", closed: "Closed", watching: "Watching", cancelled: "Cancelled", expired: "Expired", triggered: "Triggered", opened: "Opened",
    stop_loss: "Stop-loss", take_profit_1: "Target 1", take_profit_2: "Target 2", trailing_stop: "Trailing stop",
    time_stop: "Time stop", emergency_exit: "Emergency exit", manual_close: "Manual close",
  };
  return labels[value] ?? String(value).replaceAll("_", " ").replace(/^./, (char) => char.toUpperCase());
}
function localizeReason(text) {
  if (lang !== "id") return text;
  const exact = {
    "Core pool or liquidity evidence is missing.": "Data pool utama atau likuiditas hilang.",
    "Effective liquidity is below $10,000.": "Likuiditas efektif di bawah $10,000.",
    "CoinGecko reports a honeypot.": "CoinGecko melaporkan honeypot/sulit dijual.",
    "Mint or freeze authority is still active.": "Mint atau freeze authority masih aktif.",
    "Planned capital is more than 3x the tradability cap.": "Modal rencana lebih dari 3x batas kapasitas pool.",
    "Developer holding is above 10%.": "Kepemilikan developer di atas 10%.",
    "24-hour volume evidence is unavailable.": "Data volume 24 jam tidak tersedia.",
    "Planned capital is above the tradability cap.": "Modal rencana di atas batas kapasitas pool.",
    "Incomplete data: mint or freeze authority status is unknown.": "Data belum lengkap: status mint/freeze authority tidak diketahui.",
    "Incomplete data: primary pool age is unavailable.": "Data belum lengkap: umur pool utama tidak tersedia.",
    "Primary pool is younger than 24 hours.": "Pool utama berumur kurang dari 24 jam.",
    "Primary pool is younger than 7 days.": "Pool utama berumur kurang dari 7 hari.",
    "Incomplete data: holder concentration data is unavailable.": "Data belum lengkap: konsentrasi holder tidak tersedia.",
    "Top 10 raw holder concentration is above 50%.": "Konsentrasi mentah Top 10 holder di atas 50%.",
    "One unlabeled holder exceeds 30%; verify whether it is a pool, lock, exchange, or whale wallet.": "Satu holder tanpa label di atas 30%; cek apakah pool, lock, bursa, atau whale.",
    "One unlabeled holder exceeds 15%.": "Satu holder tanpa label di atas 15%.",
    "Developer holding is between 5% and 10%.": "Kepemilikan developer antara 5% dan 10%.",
    "Honeypot status is unknown and transfer behavior is unverified.": "Status honeypot tidak diketahui dan perilaku transfer belum terverifikasi.",
    "Token volume/liquidity ratio is above 25.": "Rasio volume/likuiditas token di atas 25.",
    "Primary-pool volume/liquidity ratio is above 15.": "Rasio volume/likuiditas pool utama di atas 15.",
    "Token volume/liquidity ratio is below 0.05.": "Rasio volume/likuiditas token di bawah 0.05.",
    "Recent primary-pool move is a sharp drop; entry and exit prices can shift quickly.": "Pergerakan pool utama turun tajam; harga entry/exit bisa berubah cepat.",
    "Recent primary-pool move is a sharp surge; entry and exit prices can shift quickly.": "Pergerakan pool utama naik tajam; harga entry/exit bisa berubah cepat.",
    "Recent primary-pool move is a sharp whipsaw; entry and exit prices can shift quickly.": "Pergerakan pool utama naik-turun tajam; harga entry/exit bisa berubah cepat.",
    "Solana RPC verification was unavailable.": "Verifikasi Solana RPC tidak tersedia.",
    "CoinGecko and Solana RPC disagree on mint authority; RPC was used.": "CoinGecko dan Solana RPC berbeda soal mint authority; RPC dipakai.",
    "CoinGecko and Solana RPC disagree on freeze authority; RPC was used.": "CoinGecko dan Solana RPC berbeda soal freeze authority; RPC dipakai.",
    "Launchpad migration is reported complete; that does not mean low risk or stable liquidity.": "Migrasi launchpad dilaporkan selesai; itu bukan berarti risiko rendah atau likuiditas stabil.",
    "Token-level total reserve was missing, so primary-pool reserve was used.": "Total reserve token hilang, jadi reserve pool utama dipakai.",
    "Token-level volume was missing, so primary-pool volume was used.": "Volume token hilang, jadi volume pool utama dipakai.",
    "Liquidity is fragmented across returned pools.": "Likuiditas tersebar di banyak pool.",
    "Raw holder concentration can include LP, exchange, treasury, and contract wallets.": "Konsentrasi holder mentah bisa mencakup LP, bursa, kas proyek, dan kontrak.",
  };
  if (exact[text]) return exact[text];
  return text
    .replace("Dangerous Token-2022 extension detected:", "Ekstensi Token-2022 berbahaya:")
    .replace("Token-2022 extension needs verification:", "Ekstensi Token-2022 perlu diverifikasi:")
    .replace("Unverified Token-2022 extension detected:", "Ekstensi Token-2022 belum terverifikasi:")
    .replace("Top 10 holders exceed 80% with a young primary pool or thin liquidity.", "Top 10 holder di atas 80% dengan pool muda atau likuiditas tipis.")
    .replace("Token is still on the launchpad bonding curve or migration is not confirmed complete; pre-migration liquidity can be thin and migration can disrupt trading.", "Token masih di bonding curve launchpad atau migrasi belum terkonfirmasi; likuiditas bisa tipis dan migrasi bisa mengganggu trading.")
    .replace("Honeypot feed is unavailable; authorities are revoked and no dangerous token-program transfer control was detected, but a live sell simulation was not run.", "Feed honeypot tidak tersedia; authority sudah dicabut dan tidak ada kontrol transfer berbahaya terdeteksi, tetapi simulasi jual langsung belum dijalankan.")
    .replace("Developer holding is unavailable; unavailable or low developer holding does not rule out bundled or insider wallets.", "Kepemilikan developer tidak tersedia; itu tidak menyingkirkan bundle/insider.")
    .replace("Low developer holding does not rule out bundled or insider wallets.", "Kepemilikan developer rendah tidak menyingkirkan bundle/insider.")
    .replace("Primary-pool reserve exceeds token-level total reserve; the smaller figure anchors the tradability cap.", "Reserve pool utama melebihi total reserve token; angka lebih kecil dipakai untuk batas kapasitas.");
}
function localizeBinding(text) {
  if (!text) return "—";
  if (lang !== "id") return text;
  return text
    .replace("0.5% effective liquidity", "0,5% likuiditas efektif")
    .replace("2% 24h volume", "2% volume 24 jam")
    .replace("effective liquidity below $10,000", "likuiditas efektif di bawah $10,000")
    .replace(", halved because primary-pool age is unavailable", ", dipotong setengah karena umur pool utama tidak tersedia")
    .replace(", reduced for primary-pool age", ", dikurangi karena umur pool utama");
}
function localizeNotChecked(text) {
  if (lang !== "id") return text;
  return {
    "LP burn/lock status": "status LP burn/lock",
    "wallet bundling, snipers, and insiders": "bundle dompet, sniper, dan insider",
    "deployer history": "riwayat deployer",
    "concentrated-liquidity depth": "kedalaman concentrated liquidity",
    "live sell-quote simulation": "simulasi quote jual langsung",
  }[text] ?? text;
}
function toast(message) {
  const node = $("#toast");
  node.textContent = message;
  node.hidden = false;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => { node.hidden = true; }, 3200);
}
function savePaper() {
  storage.write("long-tail-pilot-positions", positions);
  storage.write("long-tail-pilot-triggers", triggers);
  $("#positions-count").textContent =
    positions.filter((item) => item.status === "open").length +
    triggers.filter((item) => item.status === "watching").length || "";
}
function dailyLossR() {
  const today = new Date().toLocaleDateString("en-CA");
  return positions
    .filter((item) => item.status === "closed" && new Date(item.closedAt).toLocaleDateString("en-CA") === today)
    .reduce((sum, item) => sum + Math.max(0, -(item.finalR ?? 0)), 0);
}
function settings() {
  const equityUsd = Math.min(10_000_000, Math.max(10, Number($("#equity").value) || 1000));
  const riskPct = Math.min(3, Math.max(0.1, Number($("#risk").value) || 1.5));
  return { equityUsd, riskPct };
}
function persistSettings() {
  const { equityUsd, riskPct } = settings();
  storage.write("long-tail-pilot-settings", { equityUsd, riskPct });
}
function recalculatePilot() {
  if (!current) return;
  const { equityUsd, riskPct } = settings();
  const estimatedSize = Math.min(equityUsd * 0.2, equityUsd * (riskPct / 100) / 0.12);
  current.evaluation = evaluateRisk(current.evidence, Math.max(10, estimatedSize));
  current.pilot = evaluatePilot({
    evidence: current.evidence,
    evaluation: current.evaluation,
    market: current.market,
    ...settings(),
    openPositions: positions.filter((item) => item.status === "open").length,
    dailyLossR: dailyLossR(),
  });
}

function showView(view) {
  $$(".tabs [data-view]").forEach((button) => {
    button.classList.toggle("active", button.dataset.view === view);
    button.setAttribute("aria-selected", String(button.dataset.view === view));
  });
  ["radar", "plan", "positions", "journal", "validation"].forEach((name) => {
    $(`#view-${name}`).hidden = name !== view;
  });
  if (view === "positions") renderPositions();
  if (view === "journal") renderJournal();
  if (view === "validation") renderValidation();
}

function showPlanPanel(panel) {
  planPanel = panel;
  $$("[data-plan-panel]").forEach((button) => {
    const active = button.dataset.planPanel === panel;
    button.classList.toggle("active", active);
    button.setAttribute("aria-selected", String(active));
  });
  $$(".plan-panel").forEach((node) => {
    node.hidden = node.dataset.panel !== panel;
  });
  if (panel === "chart") drawChart();
}

function renderStatic() {
  const copy = t();
  document.documentElement.lang = lang;
  $("#tagline").textContent = copy.tagline;
  $('[data-mode="beginner"]').textContent = copy.beginner;
  $('[data-mode="intermediate"]').textContent = copy.intermediate;
  $$("[data-mode]").forEach((button) => button.classList.toggle("active", button.dataset.mode === mode));
  $$("[data-lang]").forEach((button) => button.classList.toggle("active", button.dataset.lang === lang));
  const tabLabels = { radar: copy.radar, plan: copy.plan, positions: copy.positions, journal: copy.journal, validation: copy.validation };
  $$(".tabs [data-view]").forEach((button) => {
    const count = button.querySelector(".count");
    button.firstChild.textContent = `${tabLabels[button.dataset.view]} `;
    if (count) button.append(count);
  });
  $("#radar-eyebrow").textContent = copy.radarEyebrow;
  $("#radar-title").textContent = copy.radarTitle;
  $("#equity-label").textContent = copy.equity;
  $("#risk-label").textContent = copy.risk;
  $("#mint-label").textContent = copy.mint;
  $("#mint").placeholder = lang === "id" ? "Tempel alamat mint Solana" : "Paste Solana mint address";
  $("#analyze-button").textContent = copy.analyze;
  $("#popular-title").textContent = copy.popularTitle;
  $("#popular-note").textContent = copy.popularNote;
  $("#popular-refresh").textContent = copy.refresh;
  $("#paste-button").textContent = lang === "id" ? "Tempel" : "Paste";
  $("#loop-eyebrow").textContent = copy.loopEyebrow;
  $("#loop-title").textContent = copy.loopTitle;
  $("#loop-list").innerHTML = copy.loop.map(([title, text], index) =>
    `<li><span>${index + 1}</span><div><strong>${escapeHtml(title)}</strong><p>${escapeHtml(text)}</p></div></li>`,
  ).join("");
  $("#guardrails-title").textContent = copy.guardrailsTitle;
  $("#guardrails-list").innerHTML = copy.guardrails.map((item) => `<li>${escapeHtml(item)}</li>`).join("");
  $("#plan-empty").textContent = copy.planEmpty;
  $("#plan-eyebrow").textContent = copy.decision;
  $("#score-label").textContent = copy.score;
  $("#refresh-plan").textContent = copy.refreshPlan;
  $("#plan-note").textContent = copy.planNote;
  $("#trade-plan-eyebrow").textContent = copy.tradePlanEyebrow;
  $("#trade-plan-title").textContent = copy.tradePlanTitle;
  $("#diagnostics-title").textContent = copy.diagnostics;
  $("#chart-note").textContent = copy.chartNote;
  $("#evidence-title").textContent = copy.evidenceTitle;
  $("#reasons-title").textContent = copy.reasonsTitle;
  $$("[data-plan-panel]").forEach((button) => {
    if (!button.dataset.badge) button.textContent = copy.planTabs[button.dataset.planPanel];
  });
  $("#chart-tab").hidden = false;
  showPlanPanel(planPanel);
  $("#positions-eyebrow").textContent = copy.positionsEyebrow;
  $("#positions-title").textContent = copy.positionsTitle;
  $("#positions-note").textContent = copy.positionsNote;
  $("#monitor-button").textContent = copy.monitor;
  $("#journal-eyebrow").textContent = copy.journalEyebrow;
  $("#journal-title").textContent = copy.journalTitle;
  $("#clear-journal").textContent = copy.clearJournal;
  $("#validation-eyebrow").textContent = copy.validationEyebrow;
  $("#validation-title").textContent = copy.validationTitle;
  $("#criteria-title").textContent = copy.criteriaTitle;
  $("#current-evidence-title").textContent = copy.currentEvidence;
  $("#footer-note").textContent = copy.footer;
  $("#glossary-button").textContent = lang === "id" ? "Istilah" : "Glossary";
  $("#glossary-title").textContent = lang === "id" ? "Istilah penting" : "Key terms";
  $("#glossary-close").textContent = lang === "id" ? "Tutup" : "Close";
  $("#glossary-list").innerHTML = (lang === "id" ? [
    ["Veto keamanan", "Risiko struktural yang memblokir trade, misalnya authority aktif."],
    ["Authority", "Hak mint/freeze token. Jika aktif, pembuat masih bisa mencetak atau membekukan token."],
    ["Bonding curve", "Fase launchpad sebelum token migrasi ke pool pasar biasa."],
    ["WAIT / READY", "WAIT berarti tunggu pullback. READY berarti rencana paper bisa diaktifkan."],
    ["R", "Satuan risiko. 1R adalah kerugian maksimum yang direncanakan."],
    ["Slippage", "Selisih harga harapan dan harga fill sebenarnya."],
    ["Expectancy", "Rata-rata hasil per trade dalam R. Butuh sampel cukup besar."],
    ["Bundle", "Dompet terhubung yang membeli bersama. Aplikasi ini belum memeriksa bundle."],
  ] : [
    ["Safety veto", "Structural risk that blocks a trade, such as active authority."],
    ["Authority", "Mint/freeze rights. If active, the creator can still mint or freeze tokens."],
    ["Bonding curve", "Launchpad phase before migration to a normal market pool."],
    ["WAIT / READY", "WAIT means wait for a pullback. READY means the paper plan can be armed."],
    ["R", "Risk unit. 1R is the planned maximum loss."],
    ["Slippage", "Difference between expected and actual fill price."],
    ["Expectancy", "Average result per trade in R. It needs a sufficient sample."],
    ["Bundle", "Linked wallets buying together. This app does not check bundles yet."],
  ]).map(([term, definition]) => `<p><strong>${escapeHtml(term)}</strong> — ${escapeHtml(definition)}</p>`).join("");
  $("#paper-pill").textContent = lang === "id" ? "Paper saja" : "Paper only";
  $("#copy-mint").textContent = lang === "id" ? "Salin mint" : "Copy mint";
  $("#positions-cta").textContent = lang === "id" ? "1 · Pilih token di Radar" : "1 · Pick a token in Radar"; $("#positions-cta").className = "primary-button";
  $("#export-journal").textContent = lang === "id" ? "Unduh data jurnal" : "Download journal data";
  updateRiskHelper();
  renderPopular();
  if (current) renderPlan();
  renderPositions();
  renderJournal();
  renderValidation();
  savePaper();
}

function updateRiskHelper() {
  const { equityUsd, riskPct } = settings();
  $("#risk-helper").textContent = t().riskHelper(equityUsd, riskPct);
}

function renderPopular() {
  const list = $("#popular-list");
  if (!popularTokens.length) {
    list.innerHTML = `<p class="muted">${escapeHtml(popularState === "error" ? t().popularError : t().loading)}</p>`;
    return;
  }
  list.innerHTML = popularTokens.map((token) => `
    <button type="button" class="popular-card" data-mint="${escapeHtml(token.mint)}">
      <span class="token-badge">${escapeHtml((token.symbol || "?").slice(0, 2).toUpperCase())}</span>
      <span class="popular-main">
        <strong>${escapeHtml(token.symbol)}</strong>
        <small>Liq ${compactMoney(token.reserveUsd)} · Vol ${compactMoney(token.volumeH24Usd)}</small>
      </span>
      <span class="popular-meta">
        <strong>${price(token.priceUsd)}</strong>
        <small class="${(token.priceChangeH24 ?? 0) >= 0 ? "positive" : "negative"}">${pct(token.priceChangeH1)} 1h · ${pct(token.priceChangeH24)} 24h</small>
      </span>
    </button>`).join("");
  $$(".popular-card").forEach((button) => {
    button.addEventListener("click", () => {
      $("#mint").value = button.dataset.mint;
      const token = popularTokens.find((item) => item.mint === button.dataset.mint);
      $("#selected-token").textContent = token ? `${lang === "id" ? "Dipilih" : "Selected"}: ${token.symbol}${token.name && token.name !== token.symbol ? ` · ${token.name}` : ""}` : "";
      analyze();
    });
  });
}

async function loadPopular() {
  if (!popularTokens.length) {
    popularState = "loading";
    renderPopular();
  }
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15_000);
  try {
    const response = await fetch("/api/popular", { signal: controller.signal });
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.error || "Popular unavailable");
    popularTokens = payload.tokens;
    popularState = "ready";
    $("#popular-updated").textContent = payload.updatedAt
      ? `${lang === "id" ? "Diperbarui" : "Updated"} ${new Date(payload.updatedAt).toLocaleTimeString(lang === "id" ? "id-ID" : "en-US")}`
      : "";
  } catch {
    if (!popularTokens.length) popularState = "error";
  } finally {
    clearTimeout(timeout);
  }
  renderPopular();
}

async function fetchAnalysis(mint, signal) {
  const { equityUsd, riskPct } = settings();
  const estimatedSize = Math.min(equityUsd * 0.2, equityUsd * (riskPct / 100) / 0.12);
  const params = new URLSearchParams({
    mint,
    capital: String(Math.max(10, estimatedSize)),
    equity: String(equityUsd),
    risk: String(riskPct),
  });
  const response = await fetch(`/api/analyze?${params}`, { signal });
  const payload = await response.json();
  if (!response.ok) throw new Error(payload.error || "Analysis failed");
  return payload;
}

async function analyze() {
  const mint = $("#mint").value.trim();
  const requestId = ++analyzeRequestId;
  analyzeController?.abort();
  analyzeController = new AbortController();
  const timeout = setTimeout(() => analyzeController.abort(), 30_000);
  const button = $("#analyze-button");
  const status = $("#status-pill");
  $("#error").hidden = true;
  button.disabled = true;
  $("#refresh-plan").disabled = true;
  status.hidden = false;
  status.textContent = t().loading;
  try {
    const payload = await fetchAnalysis(mint, analyzeController.signal);
    if (requestId !== analyzeRequestId) return;
    current = payload;
    recalculatePilot();
    renderPlan();
    showView("plan");
    const url = new URL(location.href);
    url.searchParams.set("mint", mint);
    history.replaceState({}, "", url);
  } catch (error) {
    if (requestId !== analyzeRequestId) return;
    const message = error.name === "AbortError"
      ? (lang === "id" ? "Data terlalu lama dimuat. Coba lagi." : "Data took too long to load. Try again.")
      : error.message;
    $("#error").textContent = message;
    $("#error").hidden = false;
    toast(message);
  } finally {
    clearTimeout(timeout);
    button.disabled = false;
    $("#refresh-plan").disabled = false;
    status.hidden = true;
  }
}

function numberItems(items) {
  return items.map(([label, value]) => `
    <div><dt>${escapeHtml(label)}</dt><dd>${escapeHtml(value)}</dd></div>`).join("");
}

function appendDecisionLog(entry) {
  const key = "long-tail-pilot-decision-log";
  const log = storage.read(key, []);
  const last = log.at(-1);
  const fingerprint = `${entry.mint}|${entry.action}|${entry.trace.fetchedAt}|${entry.trace.configVersion}`;
  if (last?.fingerprint === fingerprint) return;
  let hash = 2166136261;
  const text = `${last?.hash ?? "GENESIS"}|${fingerprint}|${JSON.stringify(entry.trace.rules)}`;
  for (let i = 0; i < text.length; i += 1) { hash ^= text.charCodeAt(i); hash = Math.imul(hash, 16777619); }
  log.push({ seq: log.length + 1, at: new Date().toISOString(), prevHash: last?.hash ?? "GENESIS", hash: (hash >>> 0).toString(16), fingerprint, ...entry });
  storage.write(key, log.slice(-500));
}

function renderPlan() {
  if (!current) return;
  recalculatePilot();
  const copy = t();
  const { evidence, evaluation, market, pilot } = current;
  $("#plan-empty").hidden = true;
  $("#plan-content").hidden = false;
  $("#token-title").textContent = evidence.name && evidence.name !== evidence.symbol
    ? `${evidence.name} (${evidence.symbol ?? "—"})`
    : evidence.symbol ?? evidence.name ?? "Token";
  $("#token-subtitle").textContent = evidence.mint;
  $("#token-subtitle").title = evidence.mint;
  $("#freshness").textContent = `${lang === "id" ? "Data" : "Data"} ${new Date(evidence.fetchedAt).toLocaleTimeString(lang === "id" ? "id-ID" : "en-US")}`;
  $("#plan-context").textContent = `${price(evidence.priceUsd)} · 24h ${pct(evidence.primaryPool?.priceChanges?.h24)} · MC ${compactMoney(evidence.marketCapUsd)} · Liq ${compactMoney(evidence.effectiveLiquidityUsd)}`;
  const hero = $("#action-hero");
  hero.dataset.action = pilot.action;
  $("#action-badge").textContent = pilot.action.toUpperCase();
  $("#action-title").textContent = copy.actions[pilot.action][0];
  const safetySkip = pilot.action === "skip"
    && pilot.reasons.some((item) => ["safety-caution", "reference", "veto"].includes(item.code));
  $("#action-copy").textContent = safetySkip
    ? (lang === "id"
      ? "Diblokir oleh cek keamanan/konsentrasi di bawah — bukan sekadar timing. Jangan entry sampai alasan itu berubah."
      : "Blocked by the safety/concentration checks below — not just timing. Do not enter until those reasons change.")
    : copy.actions[pilot.action][1];
  $("#setup-score").textContent = pilot.score === null ? "—" : `${Math.round(pilot.score)}/100`;
  const reasonTone = (code) => {
    if (["safety-caution", "veto", "reference", "thin-liquidity", "anomalous-flow", "falling-knife", "chasing"].includes(code)) return "reason-block";
    if (["flow-weak", "no-uptrend", "extended", "below-average", "wash-risk", "insufficient-candles"].includes(code)) return "reason-warn";
    return "reason-ok";
  };
  $("#plan-reasons").innerHTML = pilot.reasons.slice(0, mode === "beginner" ? 3 : 6)
    .map((item) => `<li class="${reasonTone(item.code)}">${escapeHtml(item[lang])}</li>`).join("");

  const arm = $("#arm-button");
  if (pilot.action === "ready") {
    arm.disabled = false;
    arm.textContent = copy.armReady;
  } else if (pilot.action === "wait") {
    arm.disabled = false;
    arm.textContent = copy.armWait;
  } else {
    arm.disabled = true;
    arm.textContent = copy.blocked;
  }

  const plan = pilot.plan;
  const nextCheck = pilot.action === "ready"
    ? (lang === "id" ? "Aktifkan hanya jika harga masih di bawah entry maksimum." : "Arm only while price remains below entry maximum.")
    : pilot.action === "wait"
      ? (lang === "id" ? `Tunggu harga menyentuh trigger dan skor tetap layak; trigger berlaku ${plan?.triggerExpiryHours ?? 4} jam.` : `Wait for price to hit the trigger and setup to remain valid; trigger lasts ${plan?.triggerExpiryHours ?? 4}h.`)
      : (lang === "id" ? `Skor perlu ≥50 untuk WAIT dan ≥70 untuk READY, tanpa veto keamanan. Skor sekarang ${pilot.score === null ? "—" : Math.round(pilot.score)}.` : `Score needs ≥50 for WAIT and ≥70 for READY, with no safety veto. Current score ${pilot.score === null ? "—" : Math.round(pilot.score)}.`);
  $("#plan-numbers").innerHTML = plan ? numberItems([
    [pilot.action === "wait" ? copy.labels.pullback : copy.labels.entry, price(plan.entryPrice)],
    [copy.labels.entryMax, price(plan.entryMaxPrice)],
    [copy.labels.size, money(plan.sizeUsd)],
    [copy.labels.quantity, count(plan.sizeUsd / plan.entryPrice)],
    [copy.labels.riskBudget, money(plan.riskBudgetUsd)],
    [copy.labels.maxLoss, money(plan.maxLossUsd)],
    [copy.labels.stop, `${price(plan.stopPrice)} (${pct(plan.stopDistancePct)})`],
    [copy.labels.tp1, price(plan.tp1Price)],
    [copy.labels.tp2, price(plan.tp2Price)],
    [copy.labels.targetProfit, `${money(plan.targetProfitTp1Usd)} / ${money(plan.targetProfitTp1Usd * 2)}`],
    [copy.labels.breakEven, price(plan.breakEvenPrice)],
    [copy.labels.cost, `${money(plan.estimatedRoundTripCostUsd)} (${pct(plan.sizeUsd ? plan.estimatedRoundTripCostUsd / plan.sizeUsd * 100 : null, 2)})`],
    [copy.labels.cap, money(plan.tradabilityCapUsd)],
    [copy.labels.bindingCap, localizeBinding(evaluation.bindingConstraint)],
    [pilot.action === "wait" ? copy.labels.triggerExpiry : copy.labels.timeStop, `${pilot.action === "wait" ? plan.triggerExpiryHours : plan.timeStopHours}h`],
    [copy.labels.nextCheck, nextCheck],
  ]) : numberItems([
    [copy.labels.price, price(evidence.priceUsd)],
    [copy.labels.liquidity, money(evidence.effectiveLiquidityUsd)],
    [copy.labels.cap, money(evaluation.suggestedMaxUsd)],
    [copy.labels.safetyVerdict, localizeEnum(evaluation.verdict)],
    [copy.labels.nextCheck, nextCheck],
  ]);

  $("#diagnostics").hidden = false;
  $("#score-components").hidden = mode !== "intermediate";
  $("#diagnostics-title").hidden = mode !== "intermediate";
  $("#score-components").innerHTML = numberItems([
    [copy.labels.extension, `${pilot.components.extension}/35 · ${pilot.extensionAtr === null ? "—" : `${pilot.extensionAtr.toFixed(2)} ATR`}`],
    [copy.labels.trend, `${pilot.components.trend}/25 · EMA20 ${price(pilot.ema20)} · EMA50 ${price(pilot.ema50)}`],
    [copy.labels.flow, `${pilot.components.flow}/25`],
    [copy.labels.volumeHealth, `${pilot.components.volume}/15 · ATR ${price(pilot.atr14)}`],
  ]);
  $("#chart-note").textContent = plan
    ? copy.chartNote
    : (lang === "id" ? "Candle 15 menit dari CoinGecko. Belum ada garis entry/stop/target karena rencana terkunci." : "15-minute CoinGecko candles. No entry/stop/target lines because the plan is locked.");
  drawChart();

  $("#evidence-source").textContent = current.solana?.error
    ? "CoinGecko API · Solana RPC unavailable"
    : "CoinGecko API · Solana RPC";
  $("#evidence-grid").innerHTML = numberItems([
    [copy.labels.safetyVerdict, localizeEnum(evaluation.verdict)],
    [copy.labels.marketCap, money(evidence.marketCapUsd)],
    [copy.labels.fdv, money(evidence.fdvUsd)],
    [copy.labels.liquidity, money(evidence.effectiveLiquidityUsd)],
    [copy.labels.totalReserve, money(evidence.totalReserveUsd)],
    [copy.labels.primaryReserve, money(evidence.primaryPool?.reserveUsd)],
    [copy.labels.volume, money(evidence.volumeH24Usd)],
    [copy.labels.poolAge, evidence.primaryPool?.ageHours ? `${Math.round(evidence.primaryPool.ageHours)}h` : "—"],
    [copy.labels.liquidityCap, money(evaluation.liquidityCapUsd)],
    [copy.labels.volumeCap, money(evaluation.volumeCapUsd)],
    [copy.labels.ageHaircut, ratio(evaluation.ageHaircutFactor)],
    [copy.labels.bindingCap, localizeBinding(evaluation.bindingConstraint)],
    [copy.labels.recentMove, `${localizeEnum(evaluation.recentMove?.state)} · 1h ${pct(evaluation.recentMove?.h1)} · 24h ${pct(evaluation.recentMove?.h24)}`],
    [copy.labels.launchpad, `${localizeEnum(evidence.launchpad?.status)}${evidence.launchpad?.graduationPercentage !== null && evidence.launchpad?.graduationPercentage !== undefined ? ` · ${pct(evidence.launchpad.graduationPercentage, 0)}` : ""}`],
    ["Mint authority", authorityLabel(authorityState(evidence.solanaRpc, evidence.solanaRpc?.mintAuthority, evidence.mintAuthority))],
    ["Freeze authority", authorityLabel(authorityState(evidence.solanaRpc, evidence.solanaRpc?.freezeAuthority, evidence.freezeAuthority))],
    [lang === "id" ? "Honeypot / sulit jual" : "Honeypot / hard to sell", String(evidence.honeypot).toLowerCase() === "true" ? (lang === "id" ? "TERDETEKSI" : "DETECTED") : evidence.honeypot === null || String(evidence.honeypot).toLowerCase() === "unknown" ? (lang === "id" ? "Belum terverifikasi" : "Not verified") : (lang === "id" ? "Tidak terdeteksi" : "Not detected")],
    [copy.labels.candles, String(market.candleCount)],
    [copy.labels.dataStatus, (() => { const values = Object.values(evidence.statuses ?? {}); const ok = values.filter((value) => value === 200).length; return values.length ? `${ok}/${values.length} ${lang === "id" ? "sumber OK" : "sources OK"}` : "—"; })()],
  ]);
  const safetyGroups = [
    [lang === "id" ? "Alasan hindari" : "Avoid reasons", evaluation.avoidReasons],
    [lang === "id" ? "Peringatan" : "Cautions", evaluation.cautionReasons],
    [lang === "id" ? "Catatan" : "Notes", evaluation.notes],
  ].filter(([, items]) => items?.length);
  $("#safety-reasons").innerHTML = safetyGroups.map(([title, items]) => `
    <h3>${escapeHtml(title)}</h3>
    <ul>${items.map((item) => `<li>${escapeHtml(localizeReason(item))}</li>`).join("")}</ul>`).join("");
  const blindSpots = [];
  if (current.solana?.error) {
    blindSpots.push(lang === "id" ? "Verifikasi Solana RPC tidak tersedia." : "Solana RPC verification unavailable.");
  }
  if (evaluation.notChecked?.length) {
    blindSpots.push(`${lang === "id" ? "Belum diperiksa" : "Not checked"}: ${evaluation.notChecked.map(localizeNotChecked).join(", ")}.`);
  }
  $("#blind-spots").textContent = blindSpots.join(" ");
  const trace = pilot.trace;
  if (trace) {
    const passed = trace.rules.filter((rule) => rule.result === "pass").length;
    $("#blind-spots").textContent += ` ${lang === "id" ? `Jejak keputusan tersimpan: ${passed}/${trace.rules.length} aturan lolos, data ${new Date(trace.fetchedAt).toLocaleTimeString(lang === "id" ? "id-ID" : "en-US")}.` : `Decision trace stored: ${passed}/${trace.rules.length} rules passed.`}`;
    appendDecisionLog({ mint: evidence.mint, action: pilot.action, score: pilot.score, trace });
  }
  renderDetail(evidence, market, pilot);
  const badges = {
    plan: copy.planTabs.plan,
    evidence: `${copy.planTabs.evidence} · ${localizeEnum(evaluation.verdict)}`,
    holders: `${copy.planTabs.holders} · Top10 ${pct(evidence.holderDistribution?.top10, 0)}`,
    pools: `${copy.planTabs.pools} · ${evidence.poolCountReturned ?? 0}`,
    chart: copy.planTabs.chart,
  };
  $$("[data-plan-panel]").forEach((button) => {
    button.dataset.badge = "1";
    button.textContent = badges[button.dataset.planPanel];
  });
  showPlanPanel(planPanel);
}


function authorityState(rpc, rpcValue, evidenceValue) {
  const rpcUsable = rpc && !rpc.error && rpc.exists === true && rpc.accountType === "mint";
  if (rpcUsable) return rpcValue ? "active" : "revoked";
  const value = evidenceValue;
  if (value === null || value === undefined || value === "") return "unknown";
  if (typeof value === "boolean") return value ? "active" : "revoked";
  const text = String(value).trim().toLowerCase();
  if (["no", "false", "0", "none", "null", "revoked"].includes(text)) return "revoked";
  if (["yes", "true", "1", "active"].includes(text)) return "active";
  return "active"; // a pubkey string means authority is still set
}
function authorityLabel(state) {
  if (state === "active") return lang === "id" ? "AKTIF" : "ACTIVE";
  if (state === "revoked") return lang === "id" ? "Sudah dicabut" : "Revoked";
  return lang === "id" ? "Tidak diketahui" : "Unknown";
}

function count(value) {
  return Number.isFinite(value)
    ? new Intl.NumberFormat("en-US").format(Math.round(value))
    : "—";
}
function ratio(value) {
  return Number.isFinite(value) ? `${value.toFixed(2)}×` : "—";
}
function shortAddress(value) {
  if (!value) return "—";
  const text = String(value);
  return text.length > 14 ? `${text.slice(0, 6)}…${text.slice(-4)}` : text;
}
function renderDetail(evidence, market, pilot) {
  const copy = t();
  const detail = copy.detail;
  const tape = pilot.tape ?? {};
  const distribution = evidence.holderDistribution ?? {};
  const pool = evidence.primaryPool ?? {};
  const volumes = pool.volumes ?? {};
  const changes = pool.priceChanges ?? {};
  const rpc = evidence.solanaRpc ?? {};
  const controls = [];
  if (authorityState(rpc, rpc.mintAuthority, evidence.mintAuthority) === "active") controls.push(detail.mintActive);
  if (authorityState(rpc, rpc.freezeAuthority, evidence.freezeAuthority) === "active") controls.push(detail.freezeActive);
  if (String(evidence.honeypot).toLowerCase() === "true") controls.push(detail.honeypot);
  else if (evidence.honeypot === null || String(evidence.honeypot).toLowerCase() === "unknown") controls.push(detail.honeypotUnknown);
  if (rpc.extensions?.length) controls.push(`${detail.extensions}: ${rpc.extensions.join(", ")}`);
  $("#control-strip").innerHTML = `
    <span class="control-pill ${controls.length ? "warn" : "ok"}">${escapeHtml(controls.length ? controls.join(" · ") : detail.controlsClean)}</span>
    <span>${escapeHtml(detail.bundleNotChecked)}</span>`;

  $("#holders-title").textContent = detail.holdersTitle;
  $("#holder-updated").textContent = distribution.lastUpdated
    ? `${detail.updated}: ${new Date(distribution.lastUpdated).toLocaleString(lang === "id" ? "id-ID" : "en-US")}`
    : "";
  $("#holder-summary").innerHTML = `<dl class="mini-grid">${numberItems([
    [detail.holderCount, count(evidence.holderCount)],
    [copy.labels.dev, pct(evidence.developerHoldingPercentage)],
    [detail.largestUnlabeled, pct(evidence.unlabeledMaxHolder)],
  ])}</dl>`;
  const buckets = [
    ["Top 10", distribution.top10],
    ["11–20", distribution.next10],
    ["21–40", distribution.next20],
    [lang === "id" ? "Sisanya" : "Rest", distribution.rest],
  ];
  const bucketTotal = buckets.reduce((sum, [, value]) => sum + (Number.isFinite(value) ? value : 0), 0);
  $("#holder-bar").innerHTML = bucketTotal > 0
    ? buckets.map(([, value], index) => `<span class="holder-segment segment-${index}" style="width:${Math.max(0, (value ?? 0) / bucketTotal * 100)}%"></span>`).join("")
    : "";
  $("#holder-distribution").innerHTML = numberItems(buckets.map(([label, value]) => [label, pct(value)]));
  const holderLimit = mode === "intermediate" ? 10 : 5;
  $("#top-holders").innerHTML = `
    <h3>${escapeHtml(detail.topHolders)}</h3>
    ${(evidence.topHolders ?? []).slice(0, holderLimit).map((holder) => `
      <div class="compact-row">
        <span>#${escapeHtml(holder.rank)} ${escapeHtml(holder.label || shortAddress(holder.address))}</span>
        <strong>${pct(holder.percentage, 2)} · ${money(holder.valueUsd)}</strong>
      </div>`).join("") || `<p class="muted">—</p>`}`;
  $("#holder-caveat").textContent = `${detail.holderCaveat} ${lang === "id" ? "Bar: Top 10 / 11–20 / 21–40 / sisanya. Top10 >50% adalah peringatan konsentrasi." : "Bar: Top 10 / 11–20 / 21–40 / rest. Top10 above 50% is a concentration warning."}`;
  $$("#top-holders .compact-row").forEach((row, index) => {
    row.title = evidence.topHolders?.[index]?.address || "";
  });

  $("#activity-title").textContent = detail.activityTitle;
  $("#activity-scope").textContent = `${detail.primaryPoolScope}: ${pool.name || pool.dex || "—"}`;
  $("#activity-grid").innerHTML = numberItems([
    [detail.volumeWindows, `${money(volumes.h1)} / ${money(volumes.h6)} / ${money(volumes.h24)}`],
    [detail.priceMove, `${pct(changes.h1)} / ${pct(changes.h6)} / ${pct(changes.h24)}`],
    [detail.turnover, ratio(tape.turnoverH24)],
    [detail.volumePace, ratio(tape.volumePace)],
    [detail.txBuySell, `${count(tape.h1?.buys)} / ${count(tape.h1?.sells)}`],
    [detail.walletsBuySell, `${count(tape.h1?.buyers)} / ${count(tape.h1?.sellers)}`],
    [detail.uniqueTraders, count(tape.h1?.uniqueTraders)],
    [detail.txPerWallet, ratio(tape.h1?.txPerTrader)],
    [detail.avgTrade, money(tape.h1?.averageTradeUsd)],
    [detail.buyUsdShare, pct(market.recentBuyVolumeSharePct)],
    [detail.outlierVolume, pct(market.anomalousVolumeSharePct, 2)],
    [lang === "id" ? "Kecepatan harga" : "Price velocity", localizeEnum(tape.velocity)],
    [lang === "id" ? "Sampel trade (≤1j / diambil)" : "Trade sample (≤1h / fetched)", `${count(market.recentTradeCount)} / ${count(market.tradeCount)}`],
    [lang === "id" ? "Volume beli / jual (sampel ≤1j)" : "Buy / sell volume (sample ≤1h)", market.recentTradeCount ? `${money(market.recentBuyVolumeUsd)} / ${money(market.recentSellVolumeUsd)}` : "—"],
    [lang === "id" ? "Net flow (sampel ≤1j)" : "Net flow (sample ≤1h)", market.recentTradeCount ? signedMoney(market.recentNetFlowUsd) : "—"],
    [lang === "id" ? "Data flow" : "Flow data", market.fetchedAt ? new Date(market.fetchedAt).toLocaleTimeString(lang === "id" ? "id-ID" : "en-US") : "—"],
  ]);
  const flags = tape.flags ?? [];
  $("#tape-flags").innerHTML = flags.length
    ? flags.map((flag) => `<span class="flag-chip">${escapeHtml(detail.flags[flag] ?? flag)}</span>`).join("")
    : `<span class="flag-chip ok">${escapeHtml(detail.noFlags)}</span>`;
  $("#activity-caveat").textContent = detail.activityCaveat;

  $("#pools-title").textContent = detail.poolsTitle;
  $("#pools-count").textContent = `${count(evidence.pools?.length)} / ${count(evidence.poolCountReturned)} ${detail.poolsFound}`;
  $("#pool-list").innerHTML = (evidence.pools ?? []).map((item) => `
    <div class="compact-row pool-row">
      <span><strong>${escapeHtml(item.name || item.dex || "Pool")}</strong>
        <small>${escapeHtml(item.dex || "")}${item.address === pool.address ? ` · ${escapeHtml(detail.primary)}` : ""} · ${escapeHtml(shortAddress(item.address))} · ${escapeHtml(detail.age)} ${Number.isFinite(item.ageHours) ? `${Math.round(item.ageHours)}h` : "—"}</small>
      </span>
      <span class="pool-metrics"><span>${detail.reserve}<strong>${money(item.reserveUsd)}</strong></span><span>Vol 24h<strong>${money(item.volumeH24Usd)}</strong></span><span>Turnover<strong>${item.reserveUsd > 0 ? ratio(item.volumeH24Usd / item.reserveUsd) : "—"}${item.reserveUsd > 0 && item.volumeH24Usd / item.reserveUsd > 15 ? ` · ${lang === "id" ? "ekstrem" : "extreme"}` : ""}</strong></span><span>24h<strong>${pct(item.priceChangeH24)}</strong></span></span>
    </div>`).join("") || `<p class="muted">—</p>`;
}

function drawChart() {
  const canvas = $("#price-chart");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const { width, height } = canvas;
  ctx.clearRect(0, 0, width, height);
  if (!current?.market?.candles?.length) return;
  const candles = current.market.candles.slice(-96);
  const plan = current.pilot.plan;
  const values = candles.map((candle) => candle.close);
  values.push(...candles.flatMap((candle) => [candle.high, candle.low]));
  if (plan) values.push(plan.entryPrice, plan.entryMaxPrice, plan.stopPrice, plan.tp1Price, plan.tp2Price);
  const rawMin = Math.min(...values);
  const rawMax = Math.max(...values);
  const rawRange = rawMax - rawMin || rawMax * 0.01 || 1;
  const min = rawMin - rawRange * 0.12;
  const max = rawMax + rawRange * 0.12;
  const range = max - min;
  const plotRight = width - 104;
  const x = (index) => 24 + index * ((plotRight - 24) / Math.max(1, candles.length - 1));
  const y = (value) => height - 24 - ((value - min) / range) * (height - 48);

  ctx.strokeStyle = "rgba(148,176,206,.18)";
  ctx.lineWidth = 1;
  for (let i = 0; i < 4; i += 1) {
    const yy = 24 + i * ((height - 48) / 3);
    ctx.beginPath(); ctx.moveTo(24, yy); ctx.lineTo(plotRight, yy); ctx.stroke();
  }
  const lines = plan ? [
    [plan.entryPrice, "#7dd3fc", "Entry"],
    [plan.entryMaxPrice, "#38bdf8", "Entry max"],
    [plan.stopPrice, "#fb7185", "Stop"],
    [plan.tp1Price, "#34d399", "TP1"],
    [plan.tp2Price, "#a7f3d0", "TP2"],
  ] : [];
  ctx.font = "12px system-ui";
  const labelRows = lines
    .map(([value, color, label]) => ({ value, color, label, labelY: y(value) + 4 }))
    .sort((a, b) => a.labelY - b.labelY);
  for (let i = 1; i < labelRows.length; i += 1) {
    labelRows[i].labelY = Math.max(labelRows[i].labelY, labelRows[i - 1].labelY + 16);
  }
  for (let i = labelRows.length - 2; i >= 0; i -= 1) {
    labelRows[i].labelY = Math.min(labelRows[i].labelY, labelRows[i + 1].labelY - 16);
  }
  for (const { value, color, label, labelY } of labelRows) {
    ctx.strokeStyle = color;
    ctx.setLineDash([5, 5]);
    ctx.beginPath(); ctx.moveTo(24, y(value)); ctx.lineTo(plotRight, y(value)); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = "rgba(11,16,22,.88)";
    ctx.fillRect(plotRight + 4, labelY - 11, 76, 15);
    ctx.fillStyle = color;
    ctx.fillText(label, plotRight + 8, labelY);
  }
  ctx.fillStyle = "rgba(11,16,22,.88)";
  ctx.fillRect(20, 4, 96, 16);
  ctx.fillStyle = "#9fb1c4";
  ctx.fillText(price(rawMax), 24, 16);
  ctx.fillStyle = "rgba(11,16,22,.88)";
  ctx.fillRect(20, height - 42, 96, 18);
  ctx.fillStyle = "#9fb1c4";
  ctx.fillText(price(rawMin), 24, height - 28);
  const firstTime = new Date(candles[0].timestamp * 1000).toLocaleString(lang === "id" ? "id-ID" : "en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
  const lastTime = new Date(candles.at(-1).timestamp * 1000).toLocaleString(lang === "id" ? "id-ID" : "en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
  ctx.fillText(firstTime, 24, height - 6);
  ctx.fillText(lastTime, width - 150, height - 6);
  const candleWidth = Math.max(2, Math.min(8, (plotRight - 24) / candles.length * 0.65));
  candles.forEach((candle, index) => {
    const xx = x(index);
    const up = candle.close >= candle.open;
    ctx.strokeStyle = up ? "#34d399" : "#fb7185";
    ctx.fillStyle = up ? "#34d399" : "#fb7185";
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(xx, y(candle.high)); ctx.lineTo(xx, y(candle.low)); ctx.stroke();
    const top = y(Math.max(candle.open, candle.close));
    const bottom = y(Math.min(candle.open, candle.close));
    ctx.fillRect(xx - candleWidth / 2, top, candleWidth, Math.max(1, bottom - top));
  });
  if (candles.length >= 20) {
    const multiplier = 2 / 21;
    let ema20 = candles[0].close;
    ctx.strokeStyle = "#fbbf24";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    candles.forEach((candle, index) => {
      ema20 = index === 0 ? candle.close : candle.close * multiplier + ema20 * (1 - multiplier);
      if (index === 0) ctx.moveTo(x(index), y(ema20));
      else ctx.lineTo(x(index), y(ema20));
    });
    ctx.stroke();
    ctx.fillStyle = "rgba(11,16,22,.88)";
    ctx.fillRect(plotRight + 4, 18, 52, 15);
    ctx.fillStyle = "#fbbf24";
    ctx.fillText("EMA20", plotRight + 8, 30);
  }
}

async function armCurrentPlan() {
  if (!current) return;
  const fetchedAt = new Date(current.evidence.fetchedAt).getTime();
  if (!Number.isFinite(fetchedAt) || Date.now() - fetchedAt > 120_000) {
    $("#mint").value = current.evidence.mint;
    await analyze();
    toast(lang === "id" ? "Data diperbarui. Periksa rencana terbaru sebelum mengaktifkan." : "Data refreshed. Review the latest plan before arming.");
    return;
  }
  recalculatePilot();
  const { evidence, pilot } = current;
  if (pilot.action === "ready") {
    if (positions.some((item) => item.status === "open" && item.mint === evidence.mint)) {
      toast(lang === "id" ? "Posisi paper token ini sudah terbuka." : "A paper position for this token is already open.");
      return;
    }
    const position = createPaperPosition({ evidence, pilot });
    if (!position) {
      toast(lang === "id" ? "Posisi paper tidak bisa diaktifkan." : "Paper position could not be armed.");
      return;
    }
    positions.unshift(position);
  } else if (pilot.action === "wait") {
    if (triggers.some((item) => item.status === "watching" && item.mint === evidence.mint)) {
      toast(lang === "id" ? "Trigger token ini sudah dipantau." : "This token trigger is already being watched.");
      return;
    }
    const trigger = createWatchTrigger({ evidence, pilot });
    if (!trigger) {
      toast(lang === "id" ? "Trigger tidak bisa diaktifkan." : "Trigger could not be armed.");
      return;
    }
    triggers.unshift(trigger);
  } else return;
  savePaper();
  renderPositions();
  showView("positions");
  toast(lang === "id" ? "Rencana paper aktif." : "Paper plan armed.");
}

function positionCard(item) {
  const copy = t();
  const isPosition = "entryPrice" in item;
  const title = `${item.symbol} · ${localizeEnum(item.status)}`;
  const pnl = isPosition ? item.totalPnlUsd ?? item.realizedPnlUsd ?? 0 : null;
  const details = isPosition ? [
    [copy.labels.entry, price(item.entryPrice)],
    [copy.labels.stop, price(item.stopPrice)],
    [`TP1 / TP2`, `${price(item.tp1Price)} / ${price(item.tp2Price)}`],
    [copy.labels.size, money(item.sizeUsd)],
    [`PnL`, `${signedMoney(pnl)} (${signedR(item.totalR)})`],
    [copy.labels.last, price(item.lastPriceUsd)],
    [copy.labels.remaining, pct((item.remainingFraction ?? 1) * 100, 0)],
    [copy.labels.opened, new Date(item.openedAt).toLocaleString(lang === "id" ? "id-ID" : "en-US")],
    [copy.labels.lastChecked, item.lastCheckedAt ? new Date(item.lastCheckedAt).toLocaleString(lang === "id" ? "id-ID" : "en-US") : "—"],
    ...(item.exitReason ? [[copy.labels.exitReason, localizeEnum(item.exitReason)]] : []),
  ] : [
    [copy.labels.entryMax, price(item.triggerPrice)],
    [copy.labels.score, item.score === null ? "—" : `${Math.round(item.score)}/100`],
    [copy.labels.expires, new Date(item.expiresAt).toLocaleString(lang === "id" ? "id-ID" : "en-US")],
  ];
  const events = isPosition && item.events?.length
    ? `<ul class="event-list">${item.events.slice(-4).map((event) =>
      `<li>${escapeHtml(localizeEnum(event.type))} · ${price(event.price)} · ${new Date(event.at).toLocaleString(lang === "id" ? "id-ID" : "en-US")}</li>`).join("")}</ul>`
    : "";
  const actions = [];
  if (isPosition && item.status === "open") {
    actions.push(`<button type="button" class="soft-button" data-close-position="${escapeHtml(item.id)}">${escapeHtml(copy.closeNow)}</button>`);
  }
  if (!isPosition && item.status === "watching") {
    actions.push(`<button type="button" class="soft-button" data-cancel-trigger="${escapeHtml(item.id)}">${escapeHtml(copy.cancel)}</button>`);
  }
  actions.push(`<button type="button" class="text-button" data-inspect-mint="${escapeHtml(item.mint)}">${escapeHtml(copy.inspect)}</button>`);
  return `<article class="position-card" data-status="${escapeHtml(item.status)}">
    <div class="position-head"><strong>${escapeHtml(title)}</strong><span class="mono muted">${escapeHtml(item.mint.slice(0, 8))}…</span></div>
    <dl class="mini-grid">${numberItems(details)}</dl>${events}
    <div class="action-buttons">${actions.join("")}</div>
  </article>`;
}

function bindPositionActions() {
  $$("[data-close-position]").forEach((button) => {
    button.addEventListener("click", async () => {
      const position = positions.find((item) => item.id === button.dataset.closePosition);
      if (!position) return;
      button.disabled = true;
      try {
        const payload = await fetchAnalysis(position.mint);
        const snapshot = {
          priceUsd: payload.evidence.priceUsd,
          liquidityUsd: payload.evidence.effectiveLiquidityUsd,
          recentSellVolumeSharePct: payload.market.recentSellVolumeSharePct,
          fetchedAt: payload.evidence.fetchedAt,
        };
        let updated = evaluatePaperPosition(position, snapshot, payload.market.candles);
        if (updated.status === "open") {
          updated = closePaperPosition(updated, snapshot.priceUsd, new Date(snapshot.fetchedAt));
        }
        positions = positions.map((item) => item.id === updated.id ? updated : item);
        savePaper();
        renderPositions();
        renderJournal();
        renderValidation();
      } catch (error) {
        toast(error.message);
        button.disabled = false;
      }
    });
  });
  $$("[data-cancel-trigger]").forEach((button) => {
    button.addEventListener("click", () => {
      triggers = triggers.map((item) =>
        item.id === button.dataset.cancelTrigger ? { ...item, status: "cancelled" } : item,
      );
      savePaper();
      renderPositions();
      renderJournal();
      renderValidation();
    });
  });
  $$("[data-inspect-mint]").forEach((button) => {
    button.addEventListener("click", () => {
      $("#mint").value = button.dataset.inspectMint;
      analyze();
    });
  });
}

function renderPaperStatus() {
  const stats = journalStats(positions);
  const open = positions.filter((item) => item.status === "open").length;
  const watching = triggers.filter((item) => item.status === "watching").length;
  $("#paper-status").innerHTML = numberItems([
    [lang === "id" ? "Posisi terbuka" : "Open positions", `${open}/3`],
    [lang === "id" ? "Trigger dipantau" : "Watching triggers", String(watching)],
    [lang === "id" ? "Rugi harian" : "Daily loss", `${dailyLossR().toFixed(2)}R / 4R`],
    [lang === "id" ? "Jurnal tertutup" : "Closed journal", `${stats.closedCount} · ${signedR(stats.expectancyR)}`],
  ]);
  $("#monitor-button").disabled = open + watching === 0;
  $("#export-journal").disabled = !positions.some((item) => item.status === "closed") && !triggers.some((item) => item.status !== "watching");
  $("#clear-journal").disabled = !positions.some((item) => item.status === "closed") && !triggers.some((item) => item.status !== "watching");
}

function renderPositions() {
  const copy = t();
  const items = [
    ...triggers.filter((item) => item.status === "watching"),
    ...positions.filter((item) => item.status === "open"),
  ];
  const stats = journalStats(positions);
  $("#positions-summary").innerHTML = numberItems([
    [lang === "id" ? "Posisi terbuka" : "Open positions", `${positions.filter((item) => item.status === "open").length}/3`],
    [lang === "id" ? "Trigger dipantau" : "Watching triggers", String(triggers.filter((item) => item.status === "watching").length)],
    [lang === "id" ? "Rugi harian" : "Daily loss", `${dailyLossR().toFixed(2)}R / 4R`],
    [copy.labels.totalPnl, stats.closedCount ? signedMoney(stats.totalPnlUsd) : "—"],
  ]);
  $("#positions-cta").hidden = items.length > 0;
  $("#positions-summary").hidden = items.length === 0;
  $("#monitor-button").hidden = items.length === 0;
  $("#positions-list").innerHTML = items.length
    ? items.map(positionCard).join("")
    : `<div class="empty-state flow-state"><strong>${lang === "id" ? "Belum ada simulasi yang berjalan" : "No simulation running yet"}</strong><p>${escapeHtml(t().noPositions)}</p><ul class="flow-list"><li><b>READY</b><span>${lang === "id" ? "posisi paper langsung dibuka" : "paper position opens"}</span></li><li><b>WAIT</b><span>${lang === "id" ? "harga dipantau sampai masuk zona pullback" : "price is watched for a pullback"}</span></li><li><b>SKIP / AVOID</b><span>${lang === "id" ? "tidak dipantau karena setup ditolak" : "not watched because the setup is rejected"}</span></li></ul><p class="muted">${lang === "id" ? "R = satuan risiko; 1R adalah rugi maksimum yang direncanakan per trade. PnL = untung/rugi simulasi." : "R is the risk unit; PnL is simulated profit/loss."}</p></div>`;
  bindPositionActions();
  renderPaperStatus();
  savePaper();
}

async function monitorPaper({ silent = false } = {}) {
  if (monitoring) return;
  const activeMints = [...new Set([
    ...positions.filter((item) => item.status === "open").map((item) => item.mint),
    ...triggers.filter((item) => item.status === "watching").map((item) => item.mint),
  ])];
  if (!activeMints.length) {
    renderPositions();
    return;
  }
  monitoring = true;
  $("#monitor-button").disabled = true;
  const failures = [];
  try {
    for (const mint of activeMints) {
      try {
        const payload = await fetchAnalysis(mint);
        const snapshot = {
          priceUsd: payload.evidence.priceUsd,
          liquidityUsd: payload.evidence.effectiveLiquidityUsd,
          recentSellVolumeSharePct: payload.market.recentSellVolumeSharePct,
          fetchedAt: payload.evidence.fetchedAt,
        };
        positions = positions.map((position) =>
          position.mint === mint && position.status === "open"
            ? evaluatePaperPosition(position, snapshot, payload.market.candles)
            : position,
        );
        const nextTriggers = [];
        for (const trigger of triggers) {
          if (trigger.mint !== mint || trigger.status !== "watching") {
            nextTriggers.push(trigger);
            continue;
          }
          const evaluated = evaluateWatchTrigger(
            trigger,
            snapshot.priceUsd,
            new Date(snapshot.fetchedAt),
            payload.market.candles,
          );
          if (evaluated.status === "triggered") {
            const pilot = evaluatePilot({
              evidence: payload.evidence,
              evaluation: payload.evaluation,
              market: payload.market,
              ...settings(),
              openPositions: positions.filter((item) => item.status === "open").length,
              dailyLossR: dailyLossR(),
            });
            const alreadyOpen = positions.some(
              (item) => item.status === "open" && item.mint === mint,
            );
            if (pilot.action === "ready" && pilot.plan && !alreadyOpen) {
              const position = createPaperPosition({
                evidence: payload.evidence,
                pilot,
                now: new Date(snapshot.fetchedAt),
              });
              if (position) positions.unshift(position);
              evaluated.status = position ? "opened" : "cancelled";
            } else {
              evaluated.status = "cancelled";
            }
          }
          nextTriggers.push(evaluated);
        }
        triggers = nextTriggers;
      } catch (error) {
        failures.push(error.message);
      } finally {
        savePaper();
      }
    }
    renderPositions();
    renderJournal();
    renderValidation();
    if (!silent || failures.length) {
      toast(failures.length
        ? (lang === "id" ? `${failures.length} token gagal diperiksa.` : `${failures.length} token check failed.`)
        : (lang === "id" ? "Posisi paper diperiksa." : "Paper positions checked."));
    }
  } finally {
    monitoring = false;
    $("#monitor-button").disabled = false;
  }
}

function renderJournal() {
  const stats = journalStats(positions);
  const hasJournal = positions.some((item) => item.status === "closed") || triggers.some((item) => item.status !== "watching");
  $("#journal-stats").hidden = stats.closedCount === 0;
  $("#export-journal").hidden = !hasJournal;
  $("#clear-journal").hidden = !hasJournal;
  const copy = t();
  $("#journal-stats").innerHTML = numberItems([
    [copy.labels.closed, String(stats.closedCount)],
    [copy.labels.winRate, stats.closedCount ? pct(stats.winRatePct) : "—"],
    [copy.labels.expectancy, stats.closedCount ? signedR(stats.expectancyR) : "—"],
    [copy.labels.totalPnl, stats.closedCount ? signedMoney(stats.totalPnlUsd) : "—"],
    [copy.labels.drawdown, stats.closedCount ? `${stats.maxDrawdownR.toFixed(2)}R` : "—"],
    [copy.labels.worst, stats.closedCount ? signedR(stats.worstR) : "—"],
  ]) + (stats.closedCount < 30 ? `<p class="muted grid-note">${escapeHtml(copy.labels.sampleWarning)}</p>` : "");
  const closed = positions.filter((item) => item.status === "closed");
  const finishedTriggers = triggers.filter((item) => item.status !== "watching");
  $("#journal-list").innerHTML = `
    ${closed.length ? closed.map(positionCard).join("") : `<div class="empty-state"><strong>${lang === "id" ? "Jurnal masih kosong" : "Journal is empty"}</strong><p>${escapeHtml(copy.noJournal)}</p></div>`}
    ${finishedTriggers.length ? `<h3>${escapeHtml(copy.triggerLog)}</h3>${finishedTriggers.map(positionCard).join("")}` : ""}`;
  bindPositionActions();
  renderPaperStatus();
}

function renderValidation() {
  const stats = journalStats(positions);
  const copy = t();
  $("#validation-copy").innerHTML = lang === "id" ? `
    <p>Sistem lama membeli token <strong>Consider</strong> dan kehilangan <strong>26,55%</strong> dalam paper trade 24 jam. Long Tail Pilot tidak boleh mengklaim lebih baik sebelum mengalahkan baseline itu setelah slippage.</p>
    <p>Baseline pembanding: beli token trending, beli Consider cara lama, dan Consider plus auto-exit saja. Pilot harus membuktikan filter WAIT, sizing, dan exit memberi expectancy lebih baik.</p>
    <p>Baseline lama: paper 24 jam, 6–7 Des 2026, $50 virtual, maks 2 posisi, fee 0,25%/sisi + impact kasar + $0,02 network, 12 trade. Jurnal lokal saat ini adalah bukti forward awal, bukan bukti profit konsisten. Minimal 30 trade tertutup sebelum expectancy dibaca serius. Threshold masih hipotesis.</p>` : `
    <p>The old system bought <strong>Consider</strong> tokens and lost <strong>26.55%</strong> in a 24-hour paper run. Long Tail Pilot cannot claim improvement until it beats that baseline after slippage.</p>
    <p>Baselines: buy trending tokens, buy old Consider tokens, and Consider plus auto-exit only. Pilot must prove WAIT timing, sizing, and exits improve expectancy.</p>
    <p>Old baseline: 24-hour paper run, Dec 6–7 2026, $50 virtual, max 2 positions, 0.25%/side fee + rough impact + $0.02 network, 12 trades. The local journal is early forward evidence, not proof of consistent profit. At least 30 closed trades are needed before expectancy is read seriously. Thresholds remain hypotheses.</p>`;
  $("#criteria-list").innerHTML = (lang === "id" ? [
    "Expectancy Pilot lebih baik dari baseline Consider lama minimal +0,15R per trade.",
    "Drawdown maksimum turun minimal 40% dari baseline lama.",
    "Kerugian trade terburuk tidak melewati -1,8R setelah slippage pesimistis.",
    "Semua setup dicatat otomatis, termasuk WAIT yang kedaluwarsa dan trade rugi.",
  ] : [
    "Pilot expectancy beats the old Consider baseline by at least +0.15R per trade.",
    "Maximum drawdown falls by at least 40% versus the old baseline.",
    "Worst trade stays within -1.8R after pessimistic slippage.",
    "Every setup is logged automatically, including expired WAIT triggers and losing trades.",
  ]).map((item, index) => {
    const status = index === 2 && stats.closedCount
      ? `${signedR(stats.worstR)} · ${stats.worstR >= -1.8 ? "PASS" : "FAIL"}`
      : index === 3
        ? `${triggers.filter((trigger) => trigger.status !== "watching").length} trigger · ${stats.closedCount} trade`
        : (lang === "id" ? "MENUNGGU baseline sebanding" : "PENDING comparable baseline");
    return `<li>${escapeHtml(item)} <strong>(${escapeHtml(status)})</strong></li>`;
  }).join("");
  $("#validation-stats").innerHTML = numberItems([
    [copy.labels.closed, String(stats.closedCount)],
    [copy.labels.expectancy, stats.closedCount ? signedR(stats.expectancyR) : "—"],
    [copy.labels.totalPnl, stats.closedCount ? signedMoney(stats.totalPnlUsd) : "—"],
    [copy.labels.drawdown, stats.closedCount ? `${stats.maxDrawdownR.toFixed(2)}R` : "—"],
    [copy.labels.worst, stats.closedCount ? signedR(stats.worstR) : "—"],
    [copy.labels.triggers, String(triggers.filter((item) => item.status !== "watching").length)],
  ]) + `<p class="muted grid-note">${escapeHtml(copy.pendingValidation)}</p>`;
}

function bindEvents() {
  $$(".tabs [data-view]").forEach((button) => {
    button.addEventListener("click", () => showView(button.dataset.view));
  });
  $$("[data-plan-panel]").forEach((button) => {
    button.addEventListener("click", () => showPlanPanel(button.dataset.planPanel));
  });
  $$("[data-lang]").forEach((button) => {
    button.addEventListener("click", () => {
      lang = button.dataset.lang;
      localStorage.setItem("long-tail-pilot-lang", lang);
      renderStatic();
    });
  });
  $$("[data-mode]").forEach((button) => {
    button.addEventListener("click", () => {
      mode = button.dataset.mode;
      localStorage.setItem("long-tail-pilot-mode", mode);
      renderStatic();
    });
  });
  $("#analyze-form").addEventListener("submit", (event) => {
    event.preventDefault();
    analyze();
  });
  $("#equity").addEventListener("input", () => { persistSettings(); updateRiskHelper(); if (current) renderPlan(); });
  $("#risk").addEventListener("input", () => { persistSettings(); updateRiskHelper(); if (current) renderPlan(); });
  $("#popular-refresh").addEventListener("click", loadPopular);
  $("#paste-button").addEventListener("click", async () => {
    try { $("#mint").value = await navigator.clipboard.readText(); }
    catch { toast(lang === "id" ? "Clipboard tidak bisa dibaca. Tempel manual." : "Clipboard could not be read. Paste manually."); }
  });
  $("#arm-button").addEventListener("click", armCurrentPlan);
  $("#refresh-plan").addEventListener("click", () => {
    if (current?.evidence?.mint) $("#mint").value = current.evidence.mint;
    analyze();
  });
  $("#monitor-button").addEventListener("click", () => monitorPaper());
  $("#positions-cta").addEventListener("click", () => showView("radar"));
  $("#glossary-button").addEventListener("click", () => $("#glossary-dialog").showModal());
  $("#glossary-close").addEventListener("click", () => $("#glossary-dialog").close());
  $("#copy-mint").addEventListener("click", async () => {
    if (!current?.evidence?.mint) return;
    try {
      await navigator.clipboard.writeText(current.evidence.mint);
      toast(lang === "id" ? "Mint tersalin." : "Mint copied.");
    } catch {
      toast(lang === "id" ? "Mint gagal disalin." : "Mint copy failed.");
    }
  });
  $("#export-journal").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify({ positions, triggers }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "long-tail-pilot-journal.json";
    link.click();
    URL.revokeObjectURL(url);
  });
  $("#clear-journal").addEventListener("click", () => {
    if (!confirm(lang === "id" ? "Hapus jurnal lokal dan trigger yang selesai?" : "Clear the local journal and finished triggers?")) return;
    positions = positions.filter((item) => item.status === "open");
    triggers = triggers.filter((item) => item.status === "watching");
    savePaper();
    renderJournal();
    renderValidation();
  });
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) monitorPaper({ silent: true });
  });
  setInterval(() => {
    if (!document.hidden) monitorPaper({ silent: true });
  }, 180_000);
}

const savedSettings = storage.read("long-tail-pilot-settings", null);
if (savedSettings) {
  if (Number.isFinite(savedSettings.equityUsd)) $("#equity").value = savedSettings.equityUsd;
  if (Number.isFinite(savedSettings.riskPct)) $("#risk").value = savedSettings.riskPct;
}
bindEvents();
renderStatic();
loadPopular();
const initialMint = new URLSearchParams(location.search).get("mint");
if (initialMint) {
  $("#mint").value = initialMint;
  analyze();
}
monitorPaper({ silent: true });
