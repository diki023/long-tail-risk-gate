import { analyzeTape, estimateEntry, estimateTradeCosts, evaluateRisk } from "./risk.js";

const presets = {
  bonk: "DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263",
  pippin: "Dfh5DzRgSvvCFDoYc2ciTkMrbDfRKybA4SoFbPmApump",
  ant: "ANTBTZQ1EUuTxUs3tfeampxdqTWPHmwyJmcWj4xoAyNe",
  usdc: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
};

const copy = {
  en: {
    tagline: "Check a small Solana token before buying: liquidity, control, holders, and tradability.",
    setupTitle: "Check a token",
    ready: "Ready",
    loading: "Loading live data…",
    loaded: "Live data loaded",
    needsAttention: "Needs attention",
    tokenLabel: "Choose a token",
    tokenPlaceholder: "Paste token address",
    paste: "Paste",
    examples: "Popular on Solana right now",
    popularNote: "Live DEX activity. Popularity is not safety — tap a token to inspect it.",
    popularRefresh: "Refresh",
    popularLoading: "Loading…",
    popularUpdated: (seconds) => `Updated ${seconds}s ago`,
    popularFallback: "Example tokens",
    popularFallbackNote: "Live popular feed unavailable, so these are static examples.",
    volumeShort: "Vol 24h",
    capitalLabel: "How much do you plan to put in?",
    capitalHelper: "Changing the amount updates the answer instantly.",
    checkRisk: "Check risk",
    answer: "Answer",
    yourPlan: "Your plan",
    suggestedMax: "Tradability cap",
    reasonsTitle: "Why?",
    nextStep: "Next step",
    copySummary: "Copy summary",
    copyShare: "Copy share URL",
    refresh: "Refresh data",
    whySummary: "Why this result?",
    advancedSummary: "Advanced details & proof",
    checklistTitle: "Simple checklist",
    limitTitle: "What set the limit?",
    snapshotTitle: "Token snapshot",
    holdersTitle: "Who holds the token?",
    copyMint: "Copy token address",
    footerData: "Data: CoinGecko API · Verification: Solana RPC",
    footerNote: "Heuristic only — not a price prediction or safety guarantee.",
    recent: "Recent:",
    liveSnapshot: "Live snapshot",
    staleSnapshot: "Stale snapshot — refresh",
    secondsAgo: "s ago",
    unavailable: "Unavailable",
    consider: "Looks reasonable",
    caution: "Be careful",
    avoid: "High risk — avoid",
    reference: "Major token",
    taxonomyConsider: "Gate result: Consider",
    taxonomyCaution: "Gate result: Caution",
    taxonomyAvoid: "Gate result: Avoid",
    taxonomyReference: "Gate result: Reference asset",
    withinLimit: "Your plan is within the tradability cap. This is not a recommended position size.",
    withinLimitCaution: "Your plan is within the tradability cap, but other risk flags still need attention.",
    overLimit: (amount) => `Your plan is ${amount} over the tradability cap.`,
    noLimit: "There is not enough reliable data to calculate a tradability cap.",
    referenceStatus: "This is a major, highly liquid token, so the small-token limit is less relevant.",
    useMax: (amount) => `Use ${amount}`,
    nextConsider: "Basic checks passed and your plan fits the tradability cap. This is not a safety guarantee; check the unchecked risks before buying.",
    nextCautionOver: (amount) => `Reduce your plan to ${amount} or less, or wait for stronger liquidity.`,
    nextCaution: "Read the caution reasons above before buying. A smaller size may be safer.",
    nextAvoid: "Skip this token for now. Reducing size does not fix every risk flag.",
    nextReference: "Use this as a comparison. This tool is mainly for smaller, riskier tokens.",
    reasonLiquidityGood: "The trading pool is large enough for your planned amount.",
    reasonLiquidityThin: "The trading pool is thin, so buying or selling could move the price a lot.",
    reasonOverLimit: "Your planned amount is larger than the tradability cap for this token.",
    reasonAuthority: "The token creator may still be able to mint or freeze tokens. That is a serious control risk.",
    reasonAuthorityGood: "No active mint or freeze authority was observed.",
    reasonConcentration: (value) => `The top 10 wallets hold ${value} of supply, so a few sellers could move the price.`,
    reasonConcentrationGood: "Holder concentration is not above the caution threshold.",
    reasonYoung: "The primary pool is young or its age is unavailable, so the tradability cap was reduced.",
    reasonDev: (value) => `The developer wallet holds ${value}, which adds sell-off risk.`,
    reasonHoneypotUnknown: "A live sell simulation was not run, so sellability is not fully verified.",
    reasonReference: "This token has deep, active markets compared with long-tail tokens.",
    reasonMissing: "Some important market data is missing, so the result is less certain.",
    hardGates: "Main safety checks",
    context: "Other signals",
    mintAccount: "Token account",
    confirmed: "Confirmed",
    notConfirmed: "Not confirmed",
    rpcUnavailable: "RPC unavailable",
    liquidityFloor: "Pool size",
    authority: "Creator control",
    noneObserved: "None observed",
    active: "Still active",
    issuerControlled: "Issuer-controlled",
    honeypot: "Sellability check",
    unverified: "Unverified",
    devHolding: "Developer holding",
    sizeVsLimit: "Your size vs limit",
    top10: "Top 10 wallets",
    largestUnlabeled: "Largest unlabeled wallet",
    poolAge: "Primary pool age",
    volumeLiquidity: "Trading activity vs pool",
    liquidityCap: "Liquidity limit · 0.5% of pool depth",
    volumeCap: "Volume limit · 2% of 24h trading",
    suggestedMaximum: "Tradability cap",
    plannedCapital: "Your planned capital",
    formulaNote: "The tradability cap is the smaller of 0.5% effective liquidity and 2% of 24h volume, reduced when the primary pool is under 7 days old or its age is unavailable. It is a liquidity ceiling, not position sizing. Bars use a log scale.",
    price: "Price",
    marketCap: "Market cap",
    fdv: "FDV",
    liquidity: "Pool depth used",
    volume: "24h volume",
    holderCount: "Holder count",
    rest: "Rest",
    holderNote: "Raw holder data can include liquidity pools, exchanges, treasuries, and contract wallets.",
    holdersCaveat: "Unlabeled accounts may include DEX pool vaults or program-owned accounts; do not read every unlabeled holder as an insider wallet.",
    notCheckedTitle: "Not checked",
    notCheckedItems: [
      "LP burn/lock status",
      "Wallet bundling, snipers, and insiders",
      "Deployer history",
      "Concentrated-liquidity depth",
      "Live sell-quote simulation",
    ],
    capitalPanelTitle: (amount) => `What ${amount} actually means`,
    simulationBadge: "Illustrative · Not a quote",
    maxLossLine: (amount) => `Maximum loss if the token goes to zero: ${amount} plus fees. Small capital limits dollar loss; it does not reduce rug, dump, or unsellable risk.`,
    smallCapitalWarning: (amount, left) => `Small-ticket fee drag: at ${amount}, fixed network fees and first-time token-account rent take a bigger slice. After a 90% drop only ${left} remains, which may not be worth exiting.`,
    costTitle: "Illustrative buy + sell cost",
    costScenario: { low: "Low", typical: "Typical", high: "High" },
    costAssumption: (fee, fixed) => `${fee}% per side + ${fixed} total network/priority`,
    costTotal: (amount, pct) => `~${amount} (${pct}%)`,
    breakEven: (pct) => `Price must rise +${pct}% to break even`,
    costNote: "The high scenario is not a cost ceiling. Actual pool fee is not checked. Excludes live slippage, MEV, wallet/bot fees, and token transfer taxes. A first buy may also lock about 0.002 SOL in refundable token-account rent.",
    downsideTitle: "If the price drops (before fees)",
    downsideLeft: (loss, left) => `-${loss} · left ${left}`,
    downsideTotal: (loss) => `-${loss} · total loss`,
    sizeMarketTitle: "Your size vs market",
    sizeVsCap: "Size vs cap",
    sizeVsLiquidity: "Size vs liquidity",
    roughImpact: "Rough size impact",
    impactNote: "Primary-pool, rough 50/50 constant-product estimate only. Concentrated-pool depth, routing, volatility, MEV, and live slippage can make actual impact higher or lower.",
    contextTitle: "Token context",
    contextLiquidity: "Effective liquidity",
    contextVolume: "Token volume (24h)",
    contextFdvLiquidity: "FDV / liquidity",
    contextMove: "24h move",
    contextHolders: "Holders",
    primaryPoolContext: (dex, ageText) => `Primary pool: ${dex} · ${ageText}`,
    volumeLiquidityContext: (value) => `${value}× liquidity`,
    thinContext: "Thin versus valuation",
    valuationContext: "Compared with valuation",
    volatilityContext: "Volatility signal, not a buy signal",
    holderContext: (top10, dev) => `Top 10 holders ${top10} (raw data, may include LP) · Dev ${dev} (deployer only)`,
    checkedScope: "Checked snapshot: liquidity and pool age, 24h volume, holders, authority, honeypot flag, and Token-2022 extensions.",
    notCheckedScope: "Not checked: live buy/sell quote, actual pool fee, transfer tax, LP burn/lock, bundled/insider wallets, and deployer history.",
    analysisTitle: (amount) => `Analysis for your ${amount}`,
    focusSmall: "Small-capital focus: price shifts, volatility, and fixed fees matter most. Market depth and holder control still matter.",
    focusLarge: "Larger-capital focus: market depth, exit capacity, activity quality, and holder control matter most. Price shifts still matter.",
    blindSpots: "Blind spots: bundle/insider wallets, LP burn/lock, deployer history, and live buy/sell quote are not checked.",
    entryTitle: "1. If price moves before you enter",
    entrySummary: (tokens, symbol, velocity) => `Snapshot ≈ ${tokens} ${symbol} · tape ${velocity}`,
    snapshotPrice: "Snapshot price",
    snapshotTokens: "Tokens at snapshot",
    velocity: "Price speed",
    velocityLabels: { unknown: "unknown", calm: "calm", active: "active", fast: "fast", extreme: "extreme" },
    entryScenario: (rise, tokens, symbol, fewer) => `Price +${rise}% before fill → ≈ ${tokens} ${symbol} (${fewer}% fewer)`,
    entrySnapshotScenario: (tokens, symbol) => `Price unchanged → ≈ ${tokens} ${symbol}`,
    entryNote: "Illustrative snapshot math before pool fees and your own size impact. CoinGecko data can lag the pool; this is not a live Jupiter quote. Example: receiving 4 instead of 10 tokens means fill price rose about +150%.",
    slippageNote: "Three different things: other traders can move price before your transaction lands; your own order can move the pool; slippage tolerance is only the worst price your wallet accepts before the swap fails.",
    tapeTitle: "2. Is trading activity heating up or fading?",
    tapeSummary: (pace, velocity) => `Volume pace ${pace} · price speed ${velocity}`,
    paceLabels: { unknown: "unknown", accelerating: "accelerating", steady: "steady", fading: "fading" },
    windowLabels: { m5: "5m", m15: "15m", m30: "30m", h1: "1h", h6: "6h", h24: "24h" },
    priceChange: "Price",
    volumeWindow: "Primary-pool volume",
    buyTxShare: "Buy tx share (1h)",
    buyerShare: "Buyer wallet share (1h)",
    uniqueTraders: "Unique traders (1h)",
    averageTrade: "Average trade (1h)",
    txPerTrader: "Tx per trader (1h)",
    volumePace: "Volume pace vs baseline",
    tapeFlags: {
      "repeat-wallets": "Repeat-wallet flow is high; bots or active traders may dominate.",
      "micro-transactions": "Many tiny trades; possible bump-bot pattern.",
      "high-turnover": "Volume is very high versus liquidity; churn or wash volume is possible.",
      "count-divergence": "Buy transaction share and buyer wallet share diverge; a few wallets may be splitting trades.",
    },
    tapeNote: "Primary pool only. Descriptive only — not a pump prediction. Buy/sell data here is transaction and wallet counts, not buy/sell USD flow. Unique traders are wallet addresses, not unique people; bots and bundles can rotate wallets.",
    absorptionTitle: "3. Can this market absorb your size?",
    absorptionSummary: (capPct, impact) => `${capPct} of tradability cap · rough own impact ${impact}`,
    sizeVsHourVolume: "Size vs 1h volume",
    sizeVsDayVolume: "Size vs 24h volume",
    downsideSectionTitle: "4. What could you lose?",
    downsideSummary: (amount, drag) => `Maximum loss ${amount} plus fees · illustrative round-trip drag ${drag}`,
    recoveryNeeded: (pct) => `Needs +${pct}% to recover`,
    supplyTitle: "5. Who can pressure the price?",
    supplySummary: (top10, dev) => `Top 10 ${top10} · labeled dev ${dev} · bundle not checked`,
    holderCountMetric: "Holder count",
    top10Metric: "Top 10 holders (raw)",
    devMetric: "Labeled developer",
    unlabeledMetric: "Largest unlabeled wallet",
    authorityMetric: "Mint/freeze authority",
    honeypotMetric: "Honeypot flag",
    extensionsMetric: "Token-2022 extensions",
    supplyNote: "Raw top-10 can include LP, exchange, treasury, and contract wallets. Labeled developer holding does not rule out bundled, sniper, or insider wallets.",
    tokenProgram: "Token program / extensions",
    copiedMint: "Token address copied.",
    copiedShare: "Share URL copied.",
    copiedBrief: "Summary copied.",
    copyFailed: "Copy failed — select and copy manually.",
    pasteBlocked: "Clipboard paste was blocked by the browser.",
    invalidMint: "Enter a valid Solana token address.",
    analysisFailed: "Live data could not be loaded. Please try again shortly.",
    noCapNeeded: "No cap needed",
    moreReasons: (count) => `+${count} more in Why this result?`,
    staleAnswer: "Token changed — press Check risk to update this answer.",
    usedMax: (amount) => `Plan updated to ${amount}.`,
    openSolscan: "Open in Solscan ↗",
    topPools: "Top pools",
    topHolders: "Top holders",
    dataRpc: "Data & RPC",
    auditLiquidity: "Liquidity and activity",
    auditHolders: "Holders and security",
    auditSolana: "Solana token account",
    reserve: "Reserve",
    volume24h: "24h volume",
    ageLabel: "Age",
    change24h: "24h change",
    link: "Link",
    rank: "Rank",
    holder: "Holder",
    label: "Label",
    share: "Share",
    value: "Value",
    unlabeled: "Unlabeled",
    unnamedPool: "Unnamed pool",
    effectiveLiquidity: "Effective liquidity",
    totalReserve: "Token total reserve",
    primaryPool: "Primary pool",
    primaryPoolReserve: "Primary pool reserve",
    volumeUsed: "24h volume used",
    volumeLiquidityRatio: "Volume / liquidity",
    primaryPoolAge: "Primary pool age",
    poolsReturned: "Pools returned",
    top10Raw: "Top 10 raw concentration",
    mintAuthorityCg: "Mint authority (CoinGecko)",
    freezeAuthorityCg: "Freeze authority (CoinGecko)",
    gtScore: "GT Score (external, not in formula)",
    holderUpdated: "Holder data updated",
    mintExists: "Mint account exists",
    ownerProgram: "Owner program",
    mintAuthority: "Mint authority",
    freezeAuthority: "Freeze authority",
    decimals: "Decimals",
    rawSupply: "Supply (raw)",
    extensions: "Extensions",
    rpcSlot: "RPC slot",
    yes: "Yes",
    no: "No",
    unknown: "Unknown",
    noneDetected: "None detected",
    avoidLabel: "Avoid",
    cautionLabel: "Caution",
    dataNoteLabel: "Data note",
    sourceLine: "Source: CoinGecko API for token, pool, holder, and security data; Solana RPC for mint-account verification.",
    language: "Language",
    exampleTokens: "Example tokens",
    recentChecks: "Recent checks",
    quickAmounts: "Quick amounts",
    loadingData: "Loading live data",
    holderDistribution: "Holder distribution",
    evidenceTabs: "Evidence tabs",
  },
  id: {
    tagline: "Cek token Solana kecil sebelum membeli: likuiditas, kontrol, pemegang, dan kemampuan diperdagangkan.",
    setupTitle: "Cek token",
    ready: "Siap",
    loading: "Mengambil data langsung…",
    loaded: "Data langsung dimuat",
    needsAttention: "Perlu perhatian",
    tokenLabel: "Pilih token",
    tokenPlaceholder: "Tempel alamat token",
    paste: "Tempel",
    examples: "Populer di Solana saat ini",
    popularNote: "Aktivitas DEX langsung. Populer bukan berarti aman — ketuk token untuk memeriksanya.",
    popularRefresh: "Perbarui",
    popularLoading: "Memuat…",
    popularUpdated: (seconds) => `Diperbarui ${seconds} detik lalu`,
    popularFallback: "Contoh token",
    popularFallbackNote: "Data populer langsung tidak tersedia, jadi ini contoh statis.",
    volumeShort: "Volume 24 jam",
    capitalLabel: "Berapa modal yang mau kamu masukkan?",
    capitalHelper: "Mengubah nominal langsung memperbarui jawaban.",
    checkRisk: "Cek risiko",
    answer: "Jawaban",
    yourPlan: "Rencana kamu",
    suggestedMax: "Batas likuiditas transaksi",
    reasonsTitle: "Kenapa?",
    nextStep: "Langkah berikutnya",
    copySummary: "Salin ringkasan",
    copyShare: "Salin URL",
    refresh: "Perbarui data",
    whySummary: "Kenapa hasilnya begitu?",
    advancedSummary: "Detail lanjutan & bukti",
    checklistTitle: "Daftar periksa sederhana",
    limitTitle: "Apa yang menentukan batasnya?",
    snapshotTitle: "Ringkasan token",
    holdersTitle: "Siapa yang memegang token?",
    copyMint: "Salin alamat token",
    footerData: "Data: API CoinGecko · Verifikasi: RPC Solana",
    footerNote: "Hanya heuristik — bukan prediksi harga atau jaminan aman.",
    recent: "Terakhir:",
    liveSnapshot: "Data langsung",
    staleSnapshot: "Data sudah lama — perbarui",
    secondsAgo: " detik lalu",
    unavailable: "Tidak tersedia",
    consider: "Masih wajar",
    caution: "Hati-hati",
    avoid: "Risiko tinggi — hindari",
    reference: "Token besar",
    taxonomyConsider: "Hasil evaluasi: Pertimbangkan",
    taxonomyCaution: "Hasil evaluasi: Waspada",
    taxonomyAvoid: "Hasil evaluasi: Hindari",
    taxonomyReference: "Hasil evaluasi: Aset referensi",
    withinLimit: "Nominal kamu masih di bawah batas likuiditas transaksi. Ini bukan rekomendasi ukuran posisi.",
    withinLimitCaution: "Nominal kamu masih di bawah batas likuiditas transaksi, tetapi ada risiko lain yang perlu diperhatikan.",
    overLimit: (amount) => `Nominal kamu ${amount} di atas batas likuiditas transaksi.`,
    noLimit: "Data yang cukup andal belum tersedia untuk menghitung batas likuiditas transaksi.",
    referenceStatus: "Ini token besar yang sangat likuid, jadi batas token kecil kurang relevan.",
    useMax: (amount) => `Pakai ${amount}`,
    nextConsider: "Pemeriksaan dasar lolos dan nominal kamu cocok dengan batas likuiditas transaksi. Ini bukan jaminan aman; cek risiko yang belum diperiksa sebelum membeli.",
    nextCautionOver: (amount) => `Turunkan nominal ke ${amount} atau kurang, atau tunggu likuiditas lebih kuat.`,
    nextCaution: "Baca alasan kehati-hatian di atas sebelum membeli. Nominal lebih kecil mungkin lebih aman.",
    nextAvoid: "Lewati token ini dulu. Mengecilkan nominal tidak memperbaiki semua risiko.",
    nextReference: "Pakai ini sebagai pembanding. Alat ini terutama untuk token kecil yang lebih berisiko.",
    reasonLiquidityGood: "Pool perdagangannya cukup besar untuk nominal rencana kamu.",
    reasonLiquidityThin: "Pool perdagangannya tipis, jadi beli atau jual bisa menggerakkan harga cukup besar.",
    reasonOverLimit: "Nominal rencana kamu lebih besar dari batas likuiditas transaksi untuk token ini.",
    reasonAuthority: "Pembuat token mungkin masih bisa mencetak atau membekukan token. Itu risiko kontrol yang serius.",
    reasonAuthorityGood: "Tidak terdeteksi otoritas mint atau freeze yang aktif.",
    reasonConcentration: (value) => `10 pemegang terbesar memegang ${value} suplai, jadi sedikit penjual bisa menggerakkan harga.`,
    reasonConcentrationGood: "Konsentrasi pemegang tidak melewati ambang kehati-hatian.",
    reasonYoung: "Pool utama masih muda atau usianya tidak tersedia, jadi batas likuiditas transaksi dikurangi.",
    reasonDev: (value) => `Dompet pengembang memegang ${value}, sehingga risiko jual besar bertambah.`,
    reasonHoneypotUnknown: "Simulasi jual langsung belum dijalankan, jadi kemampuan menjual belum terverifikasi penuh.",
    reasonReference: "Token ini punya pasar yang dalam dan aktif dibanding token long-tail.",
    reasonMissing: "Sebagian data pasar penting tidak tersedia, jadi hasilnya kurang pasti.",
    hardGates: "Pemeriksaan keamanan utama",
    context: "Sinyal lainnya",
    mintAccount: "Akun token",
    confirmed: "Terkonfirmasi",
    notConfirmed: "Tidak terkonfirmasi",
    rpcUnavailable: "RPC tidak tersedia",
    liquidityFloor: "Ukuran pool",
    authority: "Kontrol pembuat token",
    noneObserved: "Tidak terdeteksi",
    active: "Masih aktif",
    issuerControlled: "Dikontrol penerbit",
    honeypot: "Cek bisa dijual",
    unverified: "Belum terverifikasi",
    devHolding: "Kepemilikan pengembang",
    sizeVsLimit: "Nominal vs batas",
    top10: "10 pemegang terbesar",
    largestUnlabeled: "Pemegang terbesar tanpa label",
    poolAge: "Usia pool utama",
    volumeLiquidity: "Aktivitas perdagangan vs pool",
    liquidityCap: "Batas likuiditas · 0,5% kedalaman pool",
    volumeCap: "Batas volume · 2% perdagangan 24 jam",
    suggestedMaximum: "Batas likuiditas transaksi",
    plannedCapital: "Modal rencana kamu",
    formulaNote: "Batas likuiditas transaksi adalah yang lebih kecil antara 0,5% likuiditas efektif dan 2% volume 24 jam, lalu dikurangi jika pool utama berusia kurang dari 7 hari atau usianya tidak tersedia. Ini batas likuiditas, bukan penentu ukuran posisi. Bar memakai skala log.",
    price: "Harga",
    marketCap: "Kapitalisasi pasar",
    fdv: "FDV",
    liquidity: "Kedalaman pool yang dipakai",
    volume: "Volume 24 jam",
    holderCount: "Jumlah pemegang",
    rest: "Sisanya",
    holderNote: "Data pemegang mentah bisa mencakup pool likuiditas, bursa, kas proyek, dan dompet kontrak.",
    holdersCaveat: "Akun tanpa label bisa berupa brankas pool DEX atau akun program; jangan anggap semuanya dompet orang dalam.",
    notCheckedTitle: "Belum diperiksa",
    notCheckedItems: [
      "Status LP dibakar/dikunci",
      "Bundle dompet, sniper, dan orang dalam",
      "Riwayat pembuat token",
      "Kedalaman likuiditas terkonsentrasi",
      "Simulasi kuotasi jual langsung",
    ],
    capitalPanelTitle: (amount) => `Arti modal ${amount} ini`,
    simulationBadge: "Simulasi · Bukan kuotasi",
    maxLossLine: (amount) => `Rugi maksimal jika token jadi nol: ${amount} ditambah biaya. Modal kecil hanya membatasi rugi dalam dolar; risiko rug, dump, atau gagal jual tidak berkurang.`,
    smallCapitalWarning: (amount, left) => `Biaya terasa besar di modal kecil: pada ${amount}, biaya jaringan tetap dan sewa akun token pertama memakan porsi lebih besar. Setelah turun 90%, sisa hanya ${left} dan mungkin tidak sebanding dengan biaya keluar.`,
    costTitle: "Simulasi biaya beli + jual",
    costScenario: { low: "Rendah", typical: "Umum", high: "Tinggi" },
    costAssumption: (fee, fixed) => `${fee}% per sisi + total ${fixed} jaringan/prioritas`,
    costTotal: (amount, pct) => `~${amount} (${pct}%)`,
    breakEven: (pct) => `Harga harus naik +${pct}% agar impas`,
    costNote: "Skenario tinggi bukan batas maksimum biaya. Biaya pool sebenarnya belum diperiksa. Belum termasuk slippage nyata, MEV, biaya dompet/bot, dan pajak transfer token. Pembelian pertama juga bisa menahan sekitar 0,002 SOL sebagai sewa akun token yang dapat kembali.",
    downsideTitle: "Jika harga turun (sebelum biaya)",
    downsideLeft: (loss, left) => `-${loss} · sisa ${left}`,
    downsideTotal: (loss) => `-${loss} · hilang semua`,
    sizeMarketTitle: "Ukuran modal vs pasar",
    sizeVsCap: "Modal vs batas",
    sizeVsLiquidity: "Modal vs likuiditas",
    roughImpact: "Dampak ukuran kasar",
    impactNote: "Hanya perkiraan kasar pool utama 50/50. Kedalaman pool terkonsentrasi, rute transaksi, volatilitas, MEV, dan slippage nyata bisa membuat dampak sebenarnya lebih tinggi atau lebih rendah.",
    contextTitle: "Konteks token",
    contextLiquidity: "Likuiditas efektif",
    contextVolume: "Volume token (24 jam)",
    contextFdvLiquidity: "FDV / likuiditas",
    contextMove: "Pergerakan 24 jam",
    contextHolders: "Pemegang",
    primaryPoolContext: (dex, ageText) => `Pool utama: ${dex} · ${ageText}`,
    volumeLiquidityContext: (value) => `${value}× likuiditas`,
    thinContext: "Tipis dibanding valuasi",
    valuationContext: "Dibanding valuasi",
    volatilityContext: "Sinyal volatilitas, bukan sinyal beli",
    holderContext: (top10, dev) => `10 pemegang terbesar ${top10} (data mentah, bisa termasuk LP) · Pengembang ${dev} (dompet pembuat saja)`,
    checkedScope: "Sudah diperiksa: likuiditas dan usia pool, volume 24 jam, pemegang, otoritas, tanda honeypot, dan ekstensi Token-2022.",
    notCheckedScope: "Belum diperiksa: kuotasi beli/jual langsung, biaya pool sebenarnya, pajak transfer, LP dibakar/dikunci, dompet bundle/orang dalam, dan riwayat pembuat token.",
    analysisTitle: (amount) => `Analisis untuk modal ${amount} kamu`,
    focusSmall: "Fokus modal kecil: pergeseran harga, volatilitas, dan biaya tetap paling terasa. Kedalaman pasar dan kontrol pemegang tetap penting.",
    focusLarge: "Fokus modal lebih besar: kedalaman pasar, kemampuan keluar, kualitas aktivitas, dan kontrol pemegang paling penting. Pergeseran harga tetap penting.",
    blindSpots: "Titik buta: dompet bundle/orang dalam, LP dibakar/dikunci, riwayat pembuat token, dan kuotasi beli/jual langsung belum diperiksa.",
    entryTitle: "1. Jika harga bergerak sebelum kamu masuk",
    entrySummary: (tokens, symbol, velocity) => `Data saat ini ≈ ${tokens} ${symbol} · kecepatan harga ${velocity}`,
    snapshotPrice: "Harga saat data diambil",
    snapshotTokens: "Token pada harga saat ini",
    velocity: "Kecepatan harga",
    velocityLabels: { unknown: "tidak diketahui", calm: "tenang", active: "aktif", fast: "cepat", extreme: "ekstrem" },
    entryScenario: (rise, tokens, symbol, fewer) => `Harga naik +${rise}% sebelum transaksi masuk → ≈ ${tokens} ${symbol} (${fewer}% lebih sedikit)`,
    entrySnapshotScenario: (tokens, symbol) => `Harga tidak berubah → ≈ ${tokens} ${symbol}`,
    entryNote: "Simulasi dari data saat ini, sebelum biaya pool dan dampak ukuran modal kamu sendiri. Data CoinGecko bisa tertinggal dari pool; ini bukan kuotasi Jupiter langsung. Contoh: menerima 4 dari yang seharusnya 10 token berarti harga saat transaksi masuk naik sekitar +150%.",
    slippageNote: "Ada tiga hal berbeda: trader lain bisa menggerakkan harga sebelum transaksimu masuk; order kamu sendiri bisa menggerakkan pool; toleransi slippage hanya batas harga terburuk yang diterima dompet sebelum transaksi gagal.",
    tapeTitle: "2. Aktivitas perdagangan memanas atau melemah?",
    tapeSummary: (pace, velocity) => `Kecepatan volume ${pace} · kecepatan harga ${velocity}`,
    paceLabels: { unknown: "tidak diketahui", accelerating: "meningkat", steady: "stabil", fading: "melemah" },
    windowLabels: { m5: "5 menit", m15: "15 menit", m30: "30 menit", h1: "1 jam", h6: "6 jam", h24: "24 jam" },
    priceChange: "Harga",
    volumeWindow: "Primary-pool volume",
    buyTxShare: "Porsi transaksi beli (1 jam)",
    buyerShare: "Porsi dompet pembeli (1 jam)",
    uniqueTraders: "Trader unik (1 jam)",
    averageTrade: "Rata-rata transaksi (1 jam)",
    txPerTrader: "Transaksi per trader (1 jam)",
    volumePace: "Kecepatan volume vs rata-rata",
    tapeFlags: {
      "repeat-wallets": "Arus dompet berulang tinggi; bot atau trader sangat aktif mungkin mendominasi.",
      "micro-transactions": "Banyak transaksi sangat kecil; mungkin pola bump bot.",
      "high-turnover": "Volume sangat tinggi dibanding likuiditas; mungkin perputaran cepat atau volume palsu.",
      "count-divergence": "Porsi transaksi beli dan porsi dompet pembeli berbeda jauh; sedikit dompet mungkin memecah transaksi.",
    },
    tapeNote: "Hanya pool utama. Gambaran aktivitas terbaru — bukan prediksi pump. Data beli/jual di sini adalah jumlah transaksi dan dompet, bukan aliran dolar beli/jual. Trader unik berarti alamat dompet unik, bukan orang unik; bot dan bundle bisa berganti dompet.",
    absorptionTitle: "3. Apakah pasar ini sanggup menampung modal kamu?",
    absorptionSummary: (capPct, impact) => `${capPct} dari batas likuiditas transaksi · dampak modal sendiri kasar ${impact}`,
    sizeVsHourVolume: "Modal vs volume 1 jam",
    sizeVsDayVolume: "Modal vs volume 24 jam",
    downsideSectionTitle: "4. Berapa yang bisa kamu rugikan?",
    downsideSummary: (amount, drag) => `Rugi maksimal ${amount} ditambah biaya · simulasi biaya beli+jual ${drag}`,
    recoveryNeeded: (pct) => `Butuh naik +${pct}% untuk pulih`,
    supplyTitle: "5. Siapa yang bisa menekan harga?",
    supplySummary: (top10, dev) => `10 terbesar ${top10} · pengembang terlabel ${dev} · bundle belum diperiksa`,
    holderCountMetric: "Jumlah pemegang",
    top10Metric: "10 pemegang terbesar (data mentah)",
    devMetric: "Pengembang terlabel",
    unlabeledMetric: "Dompet terbesar tanpa label",
    authorityMetric: "Otoritas mint/freeze",
    honeypotMetric: "Tanda honeypot",
    extensionsMetric: "Ekstensi Token-2022",
    supplyNote: "Data mentah 10 terbesar bisa mencakup LP, bursa, kas proyek, dan dompet kontrak. Kepemilikan pengembang terlabel tidak meniadakan dompet bundle, sniper, atau orang dalam.",
    tokenProgram: "Program token / ekstensi",
    copiedMint: "Alamat token disalin.",
    copiedShare: "URL disalin.",
    copiedBrief: "Ringkasan disalin.",
    copyFailed: "Gagal menyalin — salin manual saja.",
    pasteBlocked: "Browser memblokir tempel dari papan klip.",
    invalidMint: "Masukkan alamat token Solana yang valid.",
    analysisFailed: "Data langsung gagal dimuat. Coba lagi sebentar lagi.",
    noCapNeeded: "Tanpa batas",
    moreReasons: (count) => `+${count} lainnya di Kenapa hasilnya begitu?`,
    staleAnswer: "Token berubah — tekan Cek risiko untuk memperbarui jawaban ini.",
    usedMax: (amount) => `Nominal diperbarui menjadi ${amount}.`,
    openSolscan: "Buka di Solscan ↗",
    topPools: "Pool teratas",
    topHolders: "Pemegang teratas",
    dataRpc: "Data & RPC",
    auditLiquidity: "Likuiditas dan aktivitas",
    auditHolders: "Pemegang dan keamanan",
    auditSolana: "Akun token Solana",
    reserve: "Cadangan",
    volume24h: "Volume 24 jam",
    ageLabel: "Usia",
    change24h: "Perubahan 24 jam",
    link: "Tautan",
    rank: "Peringkat",
    holder: "Pemegang",
    label: "Label",
    share: "Porsi",
    value: "Nilai",
    unlabeled: "Tanpa label",
    unnamedPool: "Pool tanpa nama",
    effectiveLiquidity: "Likuiditas efektif",
    totalReserve: "Total cadangan token",
    primaryPool: "Pool utama",
    primaryPoolReserve: "Cadangan pool utama",
    volumeUsed: "Volume 24 jam yang dipakai",
    volumeLiquidityRatio: "Volume / likuiditas",
    primaryPoolAge: "Usia pool utama",
    poolsReturned: "Pool ditemukan",
    top10Raw: "Konsentrasi mentah 10 teratas",
    mintAuthorityCg: "Otoritas mint (CoinGecko)",
    freezeAuthorityCg: "Otoritas freeze (CoinGecko)",
    gtScore: "GT Score (eksternal, tidak masuk formula)",
    holderUpdated: "Data pemegang diperbarui",
    mintExists: "Akun mint tersedia",
    ownerProgram: "Program pemilik",
    mintAuthority: "Otoritas mint",
    freezeAuthority: "Otoritas freeze",
    decimals: "Desimal",
    rawSupply: "Suplai mentah",
    extensions: "Ekstensi",
    rpcSlot: "Slot RPC",
    yes: "Ya",
    no: "Tidak",
    unknown: "Tidak diketahui",
    noneDetected: "Tidak terdeteksi",
    avoidLabel: "Hindari",
    cautionLabel: "Waspada",
    dataNoteLabel: "Catatan data",
    sourceLine: "Sumber: API CoinGecko untuk data token, pool, pemegang, dan keamanan; RPC Solana untuk verifikasi akun mint.",
    language: "Bahasa",
    exampleTokens: "Contoh token",
    recentChecks: "Pemeriksaan terakhir",
    quickAmounts: "Nominal cepat",
    loadingData: "Memuat data langsung",
    holderDistribution: "Distribusi pemegang",
    evidenceTabs: "Tab bukti",
  },
};

const form = document.querySelector("#analyze-form");
const mintInput = document.querySelector("#mint");
const capitalInput = document.querySelector("#capital");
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
let statusKey = "ready";
let popularTokens = [];
let popularLive = false;
let popularUpdatedAt = null;
const fallbackTokens = [
  { mint: presets.bonk, symbol: "BONK", name: "Bonk", rank: null, volumeH24Usd: null, priceChangeH24: null, imageUrl: null },
  { mint: presets.pippin, symbol: "Pippin", name: "Pippin", rank: null, volumeH24Usd: null, priceChangeH24: null, imageUrl: null },
  { mint: presets.ant, symbol: "ANT", name: "ANT", rank: null, volumeH24Usd: null, priceChangeH24: null, imageUrl: null },
  { mint: presets.usdc, symbol: "USDC", name: "USD Coin", rank: null, volumeH24Usd: null, priceChangeH24: null, imageUrl: null },
];

const initialParams = new URLSearchParams(window.location.search);
if (initialParams.get("mint")) mintInput.value = initialParams.get("mint");
if (initialParams.get("capital")) currentCapital = Number(initialParams.get("capital")) || 500;
let lang =
  initialParams.get("lang") ||
  localStorage.getItem("long-tail-risk-gate-lang") ||
  (navigator.language?.toLowerCase().startsWith("id") ? "id" : "en");
if (!copy[lang]) lang = "en";

function t(key, ...args) {
  const value = copy[lang][key] ?? copy.en[key] ?? key;
  return typeof value === "function" ? value(...args) : value;
}

function locale() {
  return lang === "id" ? "id-ID" : "en-US";
}

function decimal(value, digits = 2) {
  return new Intl.NumberFormat(locale(), {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value);
}

function money(value, compact = false) {
  if (value === null || value === undefined || !Number.isFinite(value)) return t("unavailable");
  return new Intl.NumberFormat(locale(), {
    style: "currency",
    currency: "USD",
    notation: compact && Math.abs(value) >= 100_000 ? "compact" : "standard",
    maximumFractionDigits: Math.abs(value) >= 1000 ? 0 : 2,
  }).format(value);
}

function price(value) {
  if (value === null || value === undefined || !Number.isFinite(value)) return t("unavailable");
  return new Intl.NumberFormat(locale(), {
    style: "currency",
    currency: "USD",
    maximumSignificantDigits: 4,
  }).format(value);
}

function tokenAmount(value) {
  if (value === null || value === undefined || !Number.isFinite(value)) return t("unavailable");
  return new Intl.NumberFormat(locale(), {
    maximumSignificantDigits: value >= 1000 ? 6 : 5,
  }).format(value);
}

function signedPercent(value) {
  if (value === null || value === undefined || !Number.isFinite(value)) return t("unavailable");
  return `${value > 0 ? "+" : ""}${decimal(value, 1)}%`;
}

function percent(value) {
  return value === null || value === undefined || !Number.isFinite(value)
    ? t("unavailable")
    : `${decimal(value)}%`;
}

function ratio(value) {
  return value === null || value === undefined || !Number.isFinite(value)
    ? t("unavailable")
    : `${decimal(value)}×`;
}

function age(value) {
  if (value === null || value === undefined || !Number.isFinite(value)) return t("unavailable");
  if (lang === "id") {
    if (value < 48) return `${decimal(value, 1)}\u00a0jam`;
    if (value < 24 * 365) return `${decimal(value / 24, 1)}\u00a0hari`;
    return `${decimal(value / (24 * 365), 1)}\u00a0tahun`;
  }
  if (value < 48) return `${decimal(value, 1)}\u00a0hours`;
  if (value < 24 * 365) return `${decimal(value / 24, 1)}\u00a0days`;
  return `${decimal(value / (24 * 365), 1)}\u00a0years`;
}

function shortAddress(value) {
  if (!value) return t("noneObserved");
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
      const definition = el("dd", "", value);
      definition.title = String(value);
      row.append(el("dt", "", label), definition);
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
    showToast(t("copyFailed"));
  }
}

function syncUrl() {
  const params = new URLSearchParams({
    mint: mintInput.value.trim(),
    capital: String(Math.round(currentCapital)),
    lang,
  });
  window.history.replaceState(null, "", `${window.location.pathname}?${params}`);
}

function setStatus(key) {
  statusKey = key;
  status.textContent = t(key);
}

function applyLanguage() {
  document.documentElement.lang = lang;
  document.querySelectorAll("[data-lang]").forEach((item) => {
    item.setAttribute("aria-pressed", String(item.dataset.lang === lang));
  });
  const text = {
    "#tagline": "tagline",
    "#setup-title": "setupTitle",
    "#token-label": "tokenLabel",
    "#paste-button": "paste",
    "#examples-label": "examples",
    "#popular-note": "popularNote",
    "#popular-refresh": "popularRefresh",
    "#capital-label": "capitalLabel",
    "#capital-helper": "capitalHelper",
    "#analyze-button": "checkRisk",
    "#answer-label": "answer",
    "#your-plan-label": "yourPlan",
    "#suggested-max-label": "suggestedMax",
    "#limit-left": "yourPlan",
    "#limit-right": "suggestedMax",
    "#reasons-title": "reasonsTitle",
    "#next-label": "nextStep",
    "#copy-brief": "copySummary",
    "#copy-share": "copyShare",
    "#refresh-button": "refresh",
    "#why-summary": "whySummary",
    "#advanced-summary": "advancedSummary",
    "#checklist-title": "checklistTitle",
    "#limit-title": "limitTitle",
    "#snapshot-title": "snapshotTitle",
    "#holders-title": "holdersTitle",
    "#holder-note": "holderNote",
    "#copy-mint": "copyMint",
    "#mint-explorer": "openSolscan",
    "#tab-pools-button": "topPools",
    "#tab-holders-button": "topHolders",
    "#tab-audit-button": "dataRpc",
    "#audit-liquidity-title": "auditLiquidity",
    "#audit-holders-title": "auditHolders",
    "#audit-solana-title": "auditSolana",
    "#footer-data": "footerData",
    "#footer-note": "footerNote",
  };
  Object.entries(text).forEach(([selector, key]) => {
    document.querySelector(selector).textContent = t(key);
  });
  mintInput.placeholder = t("tokenPlaceholder");
  document.querySelector(".lang-toggle").setAttribute("aria-label", t("language"));
  document.querySelector("#popular-tokens").setAttribute("aria-label", t("exampleTokens"));
  document.querySelector("#recent-checks").setAttribute("aria-label", t("recentChecks"));
  document.querySelector(".capital-chips").setAttribute("aria-label", t("quickAmounts"));
  loading.setAttribute("aria-label", t("loadingData"));
  document.querySelector("#holder-bar").setAttribute("aria-label", t("holderDistribution"));
  document.querySelector(".tabs").setAttribute("aria-label", t("evidenceTabs"));
  renderPopular();
  setStatus(statusKey);
  renderRecent();
  if (current) render();
  syncUrl();
}

function updatePopularTime() {
  const node = document.querySelector("#popular-updated");
  if (!popularLive || !popularUpdatedAt) {
    node.textContent = popularTokens.length ? "" : t("popularLoading");
    return;
  }
  const seconds = Math.max(0, Math.round((Date.now() - popularUpdatedAt.getTime()) / 1000));
  node.textContent = t("popularUpdated", seconds);
}

function renderPopular() {
  const container = document.querySelector("#popular-tokens");
  if (!container) return;
  document.querySelector("#examples-label").textContent =
    popularLive || !popularTokens.length ? t("examples") : t("popularFallback");
  document.querySelector("#popular-note").textContent =
    popularLive || !popularTokens.length ? t("popularNote") : t("popularFallbackNote");
  if (!popularTokens.length) {
    container.replaceChildren(
      ...Array.from({ length: 4 }, () => el("div", "popular-skeleton")),
    );
    updatePopularTime();
    return;
  }
  container.replaceChildren(
    ...popularTokens.map((token) => {
      const card = el("button", `popular-card${mintInput.value.trim() === token.mint ? " selected" : ""}`);
      card.type = "button";
      card.dataset.popularMint = token.mint;
      card.title = token.mint;
      const top = el("span", "popular-card-top");
      const avatar = el("span", "popular-avatar", (token.symbol || "?").slice(0, 2).toUpperCase());
      if (token.imageUrl) {
        const image = document.createElement("img");
        image.src = token.imageUrl;
        image.alt = "";
        image.loading = "lazy";
        image.referrerPolicy = "no-referrer";
        image.addEventListener("error", () => image.remove());
        avatar.replaceChildren(image);
      }
      top.append(
        avatar,
        el("span", "popular-symbol", token.symbol || "Token"),
        el("span", "popular-rank", token.rank ? `#${token.rank}` : ""),
      );
      const metrics = el("span", "popular-metrics");
      const change = token.priceChangeH24;
      metrics.append(
        el(
          "span",
          "popular-volume",
          token.volumeH24Usd === null
            ? "—"
            : `${t("volumeShort")} ${money(token.volumeH24Usd, true)}`,
        ),
        el(
          "span",
          `popular-change ${change > 0 ? "up" : change < 0 ? "down" : ""}`,
          change === null || change === undefined
            ? "—"
            : `${change > 0 ? "+" : ""}${decimal(change, 1)}%`,
        ),
      );
      card.append(top, el("span", "popular-name", token.name || token.symbol || "Token"), metrics);
      card.addEventListener("click", () => {
        mintInput.value = token.mint;
        renderPopular();
        analyze({ scroll: true });
      });
      return card;
    }),
  );
  updatePopularTime();
}

async function loadPopular() {
  try {
    const response = await fetch("/api/popular");
    const payload = await response.json();
    if (!response.ok || !Array.isArray(payload.tokens) || !payload.tokens.length) {
      throw new Error("Popular tokens unavailable.");
    }
    popularTokens = payload.tokens;
    popularLive = true;
    popularUpdatedAt = new Date(payload.updatedAt || Date.now());
  } catch {
    if (!popularLive) {
      popularTokens = fallbackTokens;
      popularUpdatedAt = null;
    }
  }
  renderPopular();
}

function syncCapital(value, source) {
  const capital = Math.max(1, Math.min(10_000_000, Number(value) || 1));
  currentCapital = capital;
  if (source !== "input") capitalInput.value = Math.round(capital);
  document.querySelectorAll("[data-capital]").forEach((chip) => {
    chip.classList.toggle("active", Number(chip.dataset.capital) === Math.round(capital));
  });
  syncUrl();
  render();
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

function plainReasons(evidence, evaluation) {
  const reasons = [];
  const authority = authorityState(evidence);
  const top10 = evidence.holderDistribution.top10;
  if (evaluation.verdict === "reference") {
    reasons.push(t("reasonReference"));
  }
  if (authority === "active" && evaluation.verdict !== "reference") {
    reasons.push(t("reasonAuthority"));
  }
  if (evaluation.suggestedMaxUsd !== null && currentCapital > evaluation.suggestedMaxUsd) {
    reasons.push(t("reasonOverLimit"));
  }
  if (evidence.effectiveLiquidityUsd !== null && evidence.effectiveLiquidityUsd < 100_000) {
    reasons.push(t("reasonLiquidityThin"));
  }
  if (top10 !== null && top10 > 50) {
    reasons.push(t("reasonConcentration", percent(top10)));
  }
  if (evidence.developerHoldingPercentage !== null && evidence.developerHoldingPercentage >= 5) {
    reasons.push(t("reasonDev", percent(evidence.developerHoldingPercentage)));
  }
  if (evaluation.ageHaircutFactor < 1) reasons.push(t("reasonYoung"));
  if (String(evidence.honeypot).toLowerCase() === "unknown") {
    reasons.push(t("reasonHoneypotUnknown"));
  }
  if (!evidence.primaryPool || evidence.effectiveLiquidityUsd === null || evidence.volumeH24Usd === null) {
    reasons.push(t("reasonMissing"));
  }
  if (evaluation.verdict === "consider") {
    reasons.unshift(t("reasonLiquidityGood"));
    if (authority === "none") reasons.push(t("reasonAuthorityGood"));
    if (top10 !== null && top10 <= 50) reasons.push(t("reasonConcentrationGood"));
  }
  return [...new Set(reasons)];
}

function bindingArithmetic(evidence, evaluation) {
  if (evaluation.suggestedMaxUsd === 0) return t("reasonLiquidityThin");
  if (evaluation.liquidityCapUsd === null || evaluation.volumeCapUsd === null) return t("noLimit");
  const base = evaluation.liquidityCapUsd <= evaluation.volumeCapUsd
    ? `${decimal(0.5, 1)}% × ${money(evidence.effectiveLiquidityUsd)} = ${money(evaluation.liquidityCapUsd)}`
    : `${decimal(2, 0)}% × ${money(evidence.volumeH24Usd)} = ${money(evaluation.volumeCapUsd)}`;
  return evaluation.ageHaircutFactor < 1
    ? `${base} × ${evaluation.ageHaircutFactor} = ${money(evaluation.suggestedMaxUsd)}`
    : base;
}

function localizeReason(text) {
  if (lang === "en") return text;
  const dangerousExtension = text.match(/^Dangerous Token-2022 extension detected: (.+)\.$/);
  if (dangerousExtension) {
    return `Ekstensi Token-2022 berbahaya terdeteksi: ${dangerousExtension[1]}.`;
  }
  const cautionExtension = text.match(/^Token-2022 extension needs verification: (.+)\.$/);
  if (cautionExtension) {
    return `Ekstensi Token-2022 perlu diverifikasi: ${cautionExtension[1]}.`;
  }
  const unknownExtension = text.match(/^Unverified Token-2022 extension detected: (.+)\.$/);
  if (unknownExtension) {
    return `Ekstensi Token-2022 yang belum terverifikasi terdeteksi: ${unknownExtension[1]}.`;
  }
  const reference = text.match(/^(.+) is a reference asset, not a long-tail token\. Issuer authority is shown for context\.$/);
  if (reference) {
    return `${reference[1]} adalah aset referensi, bukan token long-tail. Otoritas penerbit ditampilkan sebagai konteks.`;
  }
  const reasons = {
    "Solana RPC verification was unavailable.": "Verifikasi RPC Solana tidak tersedia.",
    "Solana RPC does not confirm this address as a mint account.": "RPC Solana tidak mengonfirmasi alamat ini sebagai akun mint.",
    "CoinGecko and Solana RPC disagree on mint authority; RPC was used.": "CoinGecko dan RPC Solana berbeda soal otoritas mint; data RPC yang dipakai.",
    "CoinGecko and Solana RPC disagree on freeze authority; RPC was used.": "CoinGecko dan RPC Solana berbeda soal otoritas freeze; data RPC yang dipakai.",
    "Core pool or liquidity evidence is missing.": "Bukti utama pool atau likuiditas tidak tersedia.",
    "Effective liquidity is below $10,000.": "Likuiditas efektif di bawah $10.000.",
    "CoinGecko reports a honeypot.": "CoinGecko melaporkan adanya honeypot.",
    "Mint or freeze authority is still active.": "Otoritas mint atau freeze masih aktif.",
    "Planned capital is more than 3x the tradability cap.": "Modal rencana lebih dari 3× batas likuiditas transaksi.",
    "Developer holding is above 10%.": "Kepemilikan pengembang di atas 10%.",
    "Top 10 holders exceed 80% with a young primary pool or thin liquidity.": "10 pemegang teratas melebihi 80% dengan pool utama muda atau likuiditas tipis.",
    "24-hour volume evidence is unavailable.": "Bukti volume 24 jam tidak tersedia.",
    "Planned capital is above the tradability cap.": "Modal rencana di atas batas likuiditas transaksi.",
    "Incomplete data: mint or freeze authority status is unknown.": "Data tidak lengkap: status otoritas mint atau freeze tidak diketahui.",
    "Incomplete data: primary pool age is unavailable.": "Data tidak lengkap: usia pool utama tidak tersedia.",
    "Primary pool is younger than 7 days.": "Pool utama berusia kurang dari 7 hari.",
    "Primary pool is younger than 24 hours.": "Pool utama berusia kurang dari 24 jam.",
    "Incomplete data: holder concentration data is unavailable.": "Data tidak lengkap: data konsentrasi pemegang tidak tersedia.",
    "Top 10 raw holder concentration is above 50%.": "Konsentrasi mentah 10 pemegang teratas di atas 50%.",
    "One unlabeled holder exceeds 15%.": "Satu pemegang tanpa label melebihi 15%.",
    "Developer holding is between 5% and 10%.": "Kepemilikan pengembang antara 5% dan 10%.",
    "One unlabeled holder exceeds 30%; verify whether it is a pool, lock, exchange, or whale wallet.": "Satu pemegang tanpa label melebihi 30%; verifikasi apakah itu pool, kunci likuiditas, bursa, atau dompet paus.",
    "Honeypot status is unknown and transfer behavior is unverified.": "Status honeypot tidak diketahui dan perilaku transfer belum terverifikasi.",
    "Token volume/liquidity ratio is above 25.": "Rasio volume/likuiditas token di atas 25.",
    "Primary-pool volume/liquidity ratio is above 15.": "Rasio volume/likuiditas pool utama di atas 15.",
    "Token volume/liquidity ratio is below 0.05.": "Rasio volume/likuiditas token di bawah 0,05.",
    "Honeypot feed is unavailable; authorities are revoked and no dangerous token-program transfer control was detected, but a live sell simulation was not run.": "Data honeypot tidak tersedia; otoritas sudah dicabut dan tidak terdeteksi kontrol transfer berbahaya dari program token, tetapi simulasi jual langsung belum dijalankan.",
    "Developer holding is unavailable; unavailable or low developer holding does not rule out bundled or insider wallets.": "Kepemilikan pengembang tidak tersedia; kepemilikan yang tidak tersedia atau rendah tidak meniadakan dompet bundle atau orang dalam.",
    "Low developer holding does not rule out bundled or insider wallets.": "Kepemilikan pengembang yang rendah tidak meniadakan dompet bundle atau orang dalam.",
    "Token-level total reserve was missing, so primary-pool reserve was used.": "Total cadangan tingkat token tidak tersedia, jadi cadangan pool utama yang dipakai.",
    "Token-level volume was missing, so primary-pool volume was used.": "Volume tingkat token tidak tersedia, jadi volume pool utama yang dipakai.",
    "Liquidity is fragmented across returned pools.": "Likuiditas tersebar di beberapa pool yang ditemukan.",
    "Primary-pool reserve exceeds token-level total reserve; the smaller figure anchors the tradability cap.": "Cadangan pool utama melebihi total cadangan tingkat token; angka yang lebih kecil dipakai untuk batas likuiditas transaksi.",
    "Raw holder concentration can include LP, exchange, treasury, and contract wallets.": "Konsentrasi pemegang mentah bisa mencakup pool likuiditas, bursa, kas proyek, dan dompet kontrak.",
  };
  return reasons[text] || text;
}

function localizedBoolean(value) {
  const normalized = String(value ?? "unknown").toLowerCase();
  if (normalized === "true" || normalized === "yes") return t("yes");
  if (normalized === "false" || normalized === "no") return t("no");
  return t("unknown");
}

function renderCapitalPanel(evidence, evaluation) {
  const estimate = estimateTradeCosts(
    currentCapital,
    evidence.effectiveLiquidityUsd,
    evaluation.suggestedMaxUsd,
  );
  if (!estimate) return;
  const tape = analyzeTape(evidence);
  const entry = estimateEntry(
    currentCapital,
    evidence.primaryPool?.priceUsd ?? evidence.priceUsd,
  );
  const symbol = evidence.symbol || "token";
  const velocityLabel = t("velocityLabels")[tape.velocity];
  const paceLabel = t("paceLabels")[tape.paceLabel];
  const impact =
    estimate.roughSizeImpactPct === null
      ? t("unavailable")
      : estimate.roughSizeImpactPct < 0.1
        ? `<${decimal(0.1, 1)}%`
        : `${decimal(estimate.roughSizeImpactPct)}%`;
  const capPct =
    estimate.pctOfCap === null ? t("unavailable") : `${decimal(estimate.pctOfCap, 1)}%`;

  document.querySelector("#capital-panel-title").textContent =
    t("analysisTitle", money(currentCapital));
  document.querySelector("#capital-panel-badge").textContent = t("simulationBadge");
  document.querySelector("#analysis-focus").textContent =
    currentCapital < 500 || (estimate.pctOfCap !== null && estimate.pctOfCap <= 25)
      ? t("focusSmall")
      : t("focusLarge");
  document.querySelector("#blind-spots-strip").textContent = t("blindSpots");

  document.querySelector("#entry-title").textContent = t("entryTitle");
  document.querySelector("#entry-summary").textContent = entry
    ? t("entrySummary", tokenAmount(entry.snapshotTokens), symbol, velocityLabel)
    : t("unavailable");
  setDefinitionList("#entry-metrics", [
    [t("snapshotPrice"), price(entry?.snapshotPriceUsd)],
    [
      t("snapshotTokens"),
      entry ? `${tokenAmount(entry.snapshotTokens)} ${symbol}` : t("unavailable"),
    ],
    [t("velocity"), velocityLabel],
  ]);
  document.querySelector("#entry-scenarios").replaceChildren(
    ...(entry?.scenarios ?? []).map((scenario) => {
      const row = el("div", "entry-row");
      row.append(
        el(
          "span",
          "",
          scenario.priceRisePct === 0
            ? t("entrySnapshotScenario", tokenAmount(scenario.tokens), symbol)
            : t(
                "entryScenario",
                decimal(scenario.priceRisePct, 0),
                tokenAmount(scenario.tokens),
                symbol,
                decimal(scenario.fewerPct, 1),
              ),
        ),
        el("strong", "", price(scenario.fillPriceUsd)),
      );
      return row;
    }),
  );
  document.querySelector("#entry-note").textContent = t("entryNote");
  document.querySelector("#slippage-note").textContent = t("slippageNote");

  document.querySelector("#tape-title").textContent = t("tapeTitle");
  document.querySelector("#tape-summary").textContent =
    t("tapeSummary", paceLabel, velocityLabel);
  const windows = ["m5", "m15", "m30", "h1", "h6", "h24"];
  document.querySelector("#tape-windows").replaceChildren(
    ...windows.map((window) => {
      const card = el("div", "tape-card");
      const change = evidence.primaryPool?.priceChanges?.[window];
      const volume = evidence.primaryPool?.volumes?.[window];
      card.append(
        el("span", "", t("windowLabels")[window]),
        el("strong", change > 0 ? "positive" : change < 0 ? "negative" : "", signedPercent(change)),
        el("small", "", `${t("volumeWindow")} ${money(volume, true)}`),
      );
      return card;
    }),
  );
  setDefinitionList("#tape-metrics", [
    [t("volumePace"), tape.volumePace === null ? t("unavailable") : `${decimal(tape.volumePace)}× · ${paceLabel}`],
    [t("buyTxShare"), tape.h1.buyTxSharePct === null ? t("unavailable") : `${decimal(tape.h1.buyTxSharePct, 1)}%`],
    [t("buyerShare"), tape.h1.buyerSharePct === null ? t("unavailable") : `${decimal(tape.h1.buyerSharePct, 1)}%`],
    [t("uniqueTraders"), tape.h1.uniqueTraders?.toLocaleString(locale()) ?? t("unavailable")],
    [t("averageTrade"), money(tape.h1.averageTradeUsd)],
    [t("txPerTrader"), tape.h1.txPerTrader === null ? t("unavailable") : decimal(tape.h1.txPerTrader, 1)],
  ]);
  const flagText = tape.flags.map((flag) => t("tapeFlags")[flag]).join(" ");
  document.querySelector("#tape-note").textContent =
    `${flagText ? `${flagText} ` : ""}${t("tapeNote")}`;

  document.querySelector("#absorption-title").textContent = t("absorptionTitle");
  document.querySelector("#absorption-summary").textContent =
    t("absorptionSummary", capPct, impact);
  const hourVolume = evidence.primaryPool?.volumes?.h1;
  const fdvLiquidity =
    evidence.fdvUsd && evidence.effectiveLiquidityUsd
      ? evidence.fdvUsd / evidence.effectiveLiquidityUsd
      : null;
  const marketCapFdv =
    evidence.marketCapUsd && evidence.fdvUsd
      ? (evidence.marketCapUsd / evidence.fdvUsd) * 100
      : null;
  setDefinitionList("#size-market", [
    [t("sizeVsCap"), capPct],
    [
      t("sizeVsLiquidity"),
      estimate.pctOfLiquidity === null
        ? t("unavailable")
        : `${decimal(estimate.pctOfLiquidity)}%`,
    ],
    [t("roughImpact"), impact],
    [
      t("sizeVsHourVolume"),
      hourVolume ? `${decimal((currentCapital / hourVolume) * 100, 1)}%` : t("unavailable"),
    ],
    [
      t("sizeVsDayVolume"),
      evidence.volumeH24Usd
        ? `${decimal((currentCapital / evidence.volumeH24Usd) * 100, 1)}%`
        : t("unavailable"),
    ],
    [t("contextLiquidity"), money(evidence.effectiveLiquidityUsd, true)],
    [t("contextVolume"), money(evidence.volumeH24Usd, true)],
    [
      t("primaryPool"),
      `${evidence.primaryPool?.dex || t("unavailable")} · ${age(evidence.primaryPool?.ageHours)}`,
    ],
    [
      t("contextFdvLiquidity"),
      fdvLiquidity === null ? t("unavailable") : `${decimal(fdvLiquidity, 1)}×`,
    ],
    [
      t("marketCap"),
      marketCapFdv === null
        ? money(evidence.marketCapUsd, true)
        : `${money(evidence.marketCapUsd, true)} · ${decimal(marketCapFdv, 1)}% FDV`,
    ],
  ]);
  document.querySelector("#impact-note").textContent = t("impactNote");

  document.querySelector("#downside-section-title").textContent =
    t("downsideSectionTitle");
  const typical = estimate.scenarios[1];
  document.querySelector("#downside-summary").textContent = t(
    "downsideSummary",
    money(currentCapital),
    `${decimal(estimate.scenarios[0].costPct, 1)}%–${decimal(estimate.scenarios[2].costPct, 1)}%`,
  );
  document.querySelector("#max-loss-line").textContent =
    t("maxLossLine", money(currentCapital));
  const warning = document.querySelector("#small-capital-warning");
  warning.hidden = !estimate.smallCapital;
  warning.textContent = t(
    "smallCapitalWarning",
    money(currentCapital),
    money(currentCapital * 0.1),
  );
  document.querySelector("#cost-title").textContent = t("costTitle");
  document.querySelector("#cost-scenarios").replaceChildren(
    ...estimate.scenarios.map((scenario) => {
      const row = el("div", "cost-row");
      const left = el("div");
      left.append(
        el("strong", "", t("costScenario")[scenario.key]),
        el(
          "span",
          "",
          t(
            "costAssumption",
            decimal(scenario.feePerSidePct),
            money(scenario.fixedRoundTripUsd),
          ),
        ),
      );
      const right = el("div", "cost-result");
      right.append(
        el(
          "strong",
          "",
          t("costTotal", money(scenario.costUsd), decimal(scenario.costPct, 1)),
        ),
        el("span", "", t("breakEven", decimal(scenario.breakEvenPct, 1))),
      );
      row.append(left, right);
      return row;
    }),
  );
  document.querySelector("#cost-note").textContent = t("costNote");
  document.querySelector("#downside-title").textContent = t("downsideTitle");
  document.querySelector("#downside-grid").replaceChildren(
    ...estimate.downside.map((item) => {
      const card = el("div", `downside-card${item.dropPct >= 90 ? " severe" : ""}`);
      card.append(
        el("strong", "", `-${item.dropPct}%`),
        el(
          "span",
          "",
          item.dropPct === 100
            ? t("downsideTotal", money(item.lossUsd))
            : `${t("downsideLeft", money(item.lossUsd), money(item.remainingUsd))} · ${t("recoveryNeeded", decimal(item.recoveryPct, 0))}`,
        ),
      );
      return card;
    }),
  );

  document.querySelector("#supply-title").textContent = t("supplyTitle");
  document.querySelector("#supply-summary").textContent = t(
    "supplySummary",
    percent(evidence.holderDistribution.top10),
    percent(evidence.developerHoldingPercentage),
  );
  const authority = authorityState(evidence);
  const extensions = evidence.solanaRpc?.extensions ?? [];
  setDefinitionList("#supply-metrics", [
    [t("holderCountMetric"), evidence.holderCount?.toLocaleString(locale()) ?? t("unavailable")],
    [t("top10Metric"), percent(evidence.holderDistribution.top10)],
    [t("devMetric"), percent(evidence.developerHoldingPercentage)],
    [t("unlabeledMetric"), percent(evidence.unlabeledMaxHolder)],
    [
      t("authorityMetric"),
      authority === "active"
        ? t("active")
        : authority === "none"
          ? t("noneObserved")
          : t("unknown"),
    ],
    [t("honeypotMetric"), localizedBoolean(evidence.honeypot)],
    [
      t("extensionsMetric"),
      extensions.length ? extensions.join(", ") : t("noneDetected"),
    ],
  ]);
  document.querySelector("#supply-note").textContent = t("supplyNote");
  document.querySelector("#checked-scope").textContent = t("checkedScope");
  document.querySelector("#not-checked-scope").textContent = t("notCheckedScope");
}

function renderChecklist(evidence, evaluation) {
  const authority = authorityState(evidence);
  const isReference = evaluation.verdict === "reference";
  const honeypot = String(evidence.honeypot ?? "unknown").toLowerCase();
  const top10 = evidence.holderDistribution.top10;
  const dev = evidence.developerHoldingPercentage;
  const rows = [
    ["group", t("hardGates")],
    [
      evidence.solanaRpc?.exists === true && evidence.solanaRpc?.accountType === "mint"
        ? "pass"
        : evidence.solanaRpc?.error
          ? "unknown"
          : "fail",
      t("mintAccount"),
      evidence.solanaRpc?.error ? t("rpcUnavailable") : evidence.solanaRpc?.exists ? t("confirmed") : t("notConfirmed"),
    ],
    [
      evidence.effectiveLiquidityUsd === null ? "unknown" : evidence.effectiveLiquidityUsd >= 10_000 ? "pass" : "fail",
      t("liquidityFloor"),
      money(evidence.effectiveLiquidityUsd, true),
    ],
    [
      isReference ? "unknown" : authority === "none" ? "pass" : authority === "active" ? "fail" : "unknown",
      t("authority"),
      isReference ? t("issuerControlled") : authority === "none" ? t("noneObserved") : authority === "active" ? t("active") : t("unavailable"),
    ],
    [
      honeypot === "true" ? "fail" : honeypot === "false" ? "pass" : "unknown",
      t("honeypot"),
      honeypot === "unknown" ? t("unverified") : localizedBoolean(honeypot),
    ],
    [
      dev === null ? "unknown" : dev > 10 ? "fail" : dev >= 5 ? "warn" : "pass",
      t("devHolding"),
      percent(dev),
    ],
    [
      evaluation.avoidReasons.some((reason) => reason.startsWith("Dangerous Token-2022"))
        ? "fail"
        : evaluation.cautionReasons.some((reason) => reason.includes("Token-2022 extension"))
          ? "warn"
          : evidence.solanaRpc?.ownerProgram
            ? "pass"
            : "unknown",
      t("tokenProgram"),
      evidence.solanaRpc?.extensions?.length
        ? evidence.solanaRpc.extensions.join(", ")
        : evidence.solanaRpc?.ownerProgram
          ? t("noneDetected")
          : t("unavailable"),
    ],
    ["group", t("context")],
    [
      evaluation.capitalMultiple === null ? "unknown" : evaluation.capitalMultiple <= 1 ? "pass" : evaluation.capitalMultiple <= 3 ? "warn" : "fail",
      t("sizeVsLimit"),
      ratio(evaluation.capitalMultiple),
    ],
    [
      top10 === null || top10 === 0 ? "unknown" : top10 > 50 ? "warn" : "pass",
      t("top10"),
      percent(top10),
    ],
    [
      evidence.unlabeledMaxHolder === null ? "unknown" : evidence.unlabeledMaxHolder > 15 ? "warn" : "pass",
      t("largestUnlabeled"),
      percent(evidence.unlabeledMaxHolder),
    ],
    [
      evidence.primaryPool?.ageHours === null || evidence.primaryPool?.ageHours === undefined
        ? "unknown"
        : evidence.primaryPool.ageHours < 24 * 7
          ? "warn"
          : "pass",
      t("poolAge"),
      age(evidence.primaryPool?.ageHours),
    ],
    [
      evaluation.vlToken === null ? "unknown" : evaluation.vlToken > 25 || evaluation.vlToken < 0.05 ? "warn" : "pass",
      t("volumeLiquidity"),
      ratio(evaluation.vlToken),
    ],
  ];
  const icons = { pass: "✓", warn: "!", fail: "×", unknown: "?" };
  document.querySelector("#risk-checklist").replaceChildren(
    ...rows.map((row) => {
      if (row[0] === "group") return el("div", "check-group", row[1]);
      const [state, label, detail] = row;
      const node = el("div", `check-row ${state}`);
      node.append(el("span", "check-icon", icons[state]), el("span", "check-label", label), el("span", "check-detail", detail));
      return node;
    }),
  );
}

function renderCapBars(evidence, evaluation) {
  const rows = [
    [t("liquidityCap"), evaluation.liquidityCapUsd, evaluation.liquidityCapUsd <= evaluation.volumeCapUsd ? "binding" : ""],
    [t("volumeCap"), evaluation.volumeCapUsd, evaluation.volumeCapUsd < evaluation.liquidityCapUsd ? "binding" : ""],
    [t("suggestedMaximum"), evaluation.suggestedMaxUsd, "suggested"],
    [t("plannedCapital"), currentCapital, "planned"],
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
  document.querySelector("#formula-note").textContent =
    `${bindingArithmetic(evidence, evaluation)}. ${t("formulaNote")}`;
}

function renderHolders(evidence) {
  const distribution = evidence.holderDistribution;
  const segments = [
    ["top10", t("top10"), distribution.top10, "#ff7166"],
    ["next10", "11–20", distribution.next10, "#ffc24b"],
    ["next20", "21–40", distribution.next20, "#7c8da6"],
    ["rest", t("rest"), distribution.rest, "#3ddc84"],
  ];
  document.querySelector("#holder-bar").replaceChildren(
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
    [t("holderCount"), evidence.holderCount?.toLocaleString(lang === "id" ? "id-ID" : "en-US") || t("unavailable")],
    [t("largestUnlabeled"), percent(evidence.unlabeledMaxHolder)],
    [t("devHolding"), percent(evidence.developerHoldingPercentage)],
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

function explorerLink(address) {
  if (!address) return t("unavailable");
  const link = el("a", "text-button", "Solscan ↗");
  link.href = `https://solscan.io/account/${address}`;
  link.target = "_blank";
  link.rel = "noreferrer";
  return link;
}

function renderDrilldown(evidence, solana, evaluation) {
  document.querySelector("#tab-pools").replaceChildren(
    evidence.pools?.length
      ? table(
          ["Pool", "DEX", t("reserve"), t("volume24h"), t("ageLabel"), t("change24h"), t("link")],
          evidence.pools.map((pool) => [
            pool.name || t("unnamedPool"),
            pool.dex || t("unavailable"),
            money(pool.reserveUsd, true),
            money(pool.volumeH24Usd, true),
            age(pool.ageHours),
            pool.priceChangeH24 === null ? t("unavailable") : `${decimal(pool.priceChangeH24)}%`,
            explorerLink(pool.address),
          ]),
        )
      : el("p", "muted", t("unavailable")),
  );
  document.querySelector("#tab-holders").replaceChildren(
    el("p", "muted", t("holdersCaveat")),
    evidence.topHolders?.length
      ? table(
          [t("rank"), t("holder"), t("label"), t("share"), t("value"), t("link")],
          evidence.topHolders.map((holder) => [
            String(holder.rank),
            shortAddress(holder.address),
            el("span", `badge ${holder.label ? "" : "unlabeled"}`, holder.label || t("unlabeled")),
            percent(holder.percentage),
            money(holder.valueUsd, true),
            explorerLink(holder.address),
          ]),
        )
      : el("p", "muted", t("unavailable")),
  );
  setDefinitionList("#liquidity-evidence", [
    [t("effectiveLiquidity"), money(evidence.effectiveLiquidityUsd)],
    [t("totalReserve"), money(evidence.totalReserveUsd)],
    [t("primaryPool"), evidence.primaryPool?.name || t("unavailable")],
    [t("primaryPoolReserve"), money(evidence.primaryPool?.reserveUsd)],
    [t("volumeUsed"), money(evidence.volumeH24Usd)],
    [t("volumeLiquidityRatio"), ratio(evaluation.vlToken)],
    [t("primaryPoolAge"), age(evidence.primaryPool?.ageHours)],
    [t("poolsReturned"), String(evidence.poolCountReturned)],
  ]);
  setDefinitionList("#holder-evidence", [
    [t("holderCount"), evidence.holderCount?.toLocaleString(lang === "id" ? "id-ID" : "en-US") || t("unavailable")],
    [t("top10Raw"), percent(evidence.holderDistribution.top10)],
    [t("largestUnlabeled"), percent(evidence.unlabeledMaxHolder)],
    [t("devHolding"), percent(evidence.developerHoldingPercentage)],
    [t("mintAuthorityCg"), evidence.mintAuthority ? localizedBoolean(evidence.mintAuthority) : t("unavailable")],
    [t("freezeAuthorityCg"), evidence.freezeAuthority ? localizedBoolean(evidence.freezeAuthority) : t("unavailable")],
    ["Honeypot", localizedBoolean(evidence.honeypot)],
    [t("gtScore"), evidence.gtScore === null ? t("unavailable") : decimal(evidence.gtScore, 1)],
    [t("holderUpdated"), evidence.holderDistribution.lastUpdated ? new Date(evidence.holderDistribution.lastUpdated).toLocaleDateString(lang === "id" ? "id-ID" : "en-US", { day: "numeric", month: "short", year: "numeric" }) : t("unavailable")],
  ]);
  setDefinitionList("#solana-evidence", [
    [t("mintExists"), solana.exists === null ? t("unavailable") : solana.exists ? t("yes") : t("no")],
    [t("ownerProgram"), shortAddress(solana.ownerProgram)],
    [t("mintAuthority"), solana.error ? t("rpcUnavailable") : shortAddress(solana.mintAuthority)],
    [t("freezeAuthority"), solana.error ? t("rpcUnavailable") : shortAddress(solana.freezeAuthority)],
    [t("decimals"), solana.decimals ?? t("unavailable")],
    [
      t("rawSupply"),
      solana.supply
        ? new Intl.NumberFormat(lang === "id" ? "id-ID" : "en-US", {
            notation: "compact",
            maximumFractionDigits: 2,
          }).format(Number(solana.supply))
        : t("unavailable"),
    ],
    [t("extensions"), solana.extensions?.length ? solana.extensions.join(", ") : t("noneDetected")],
    [t("rpcSlot"), solana.slot?.toLocaleString(lang === "id" ? "id-ID" : "en-US") || t("unavailable")],
  ]);
  const rawRows = [
    ...evaluation.avoidReasons.map((text) => ["avoid", t("avoidLabel"), localizeReason(text)]),
    ...evaluation.cautionReasons.map((text) => ["caution", t("cautionLabel"), localizeReason(text)]),
    ...evaluation.notes.map((text) => ["note", t("dataNoteLabel"), localizeReason(text)]),
  ];
  document.querySelector("#raw-reasons").replaceChildren(
    ...rawRows.map(([kind, label, text]) => {
      const row = el("div", `reason ${kind}`);
      row.append(el("strong", "", `${label}: `), document.createTextNode(text));
      return row;
    }),
  );
  document.querySelector("#source-line").textContent = t("sourceLine");
}

function updateFreshness() {
  if (!current) return;
  const seconds = Math.max(0, Math.round((Date.now() - new Date(current.evidence.fetchedAt).getTime()) / 1000));
  const node = document.querySelector("#freshness");
  node.textContent = seconds < 75
    ? `${t("liveSnapshot")} · ${seconds}${t("secondsAgo")}`
    : `${t("staleSnapshot")} · ${seconds}${t("secondsAgo")}`;
  node.classList.toggle("stale", seconds >= 75);
}

function render() {
  if (!current) return;
  const evidence = current.evidence;
  const evaluation = evaluateRisk(evidence, currentCapital);
  result.hidden = false;
  loading.hidden = true;

  document.querySelector("#token-avatar").textContent =
    (evidence.symbol || evidence.name || "?").slice(0, 2).toUpperCase();
  document.querySelector("#token-title").textContent =
    `${evidence.symbol || "Token"}${evidence.name && evidence.name !== evidence.symbol ? ` · ${evidence.name}` : ""}`;
  document.querySelector("#token-subtitle").textContent = shortAddress(evidence.mint);
  document.querySelector("#token-subtitle").title = evidence.mint;
  document.querySelector("#mint-explorer").href = `https://solscan.io/token/${evidence.mint}`;
  updateFreshness();

  const card = document.querySelector("#verdict-card");
  const isStale = mintInput.value.trim() !== evidence.mint;
  card.className = `panel answer-card ${evaluation.verdict}${isStale ? " stale" : ""}`;
  const staleBanner = document.querySelector("#stale-banner");
  staleBanner.hidden = !isStale;
  staleBanner.textContent = t("staleAnswer");
  document.querySelector("#verdict-title").textContent = t(evaluation.verdict);
  document.querySelector("#verdict-taxonomy").textContent =
    t(`taxonomy${evaluation.verdict[0].toUpperCase()}${evaluation.verdict.slice(1)}`);
  document.querySelector("#verdict-icon").textContent = {
    consider: "✓",
    caution: "!",
    avoid: "×",
    reference: "i",
  }[evaluation.verdict];
  document.querySelector("#planned-capital").textContent = money(currentCapital);
  document.querySelector("#suggested-max").textContent =
    evaluation.verdict === "reference" ? t("noCapNeeded") : money(evaluation.suggestedMaxUsd);
  document.querySelector("#limit-visual").hidden = evaluation.verdict === "reference";

  const overBy = evaluation.suggestedMaxUsd === null ? null : currentCapital - evaluation.suggestedMaxUsd;
  document.querySelector("#status-sentence").textContent =
    evaluation.verdict === "reference"
      ? t("referenceStatus")
      : evaluation.suggestedMaxUsd === null
        ? t("noLimit")
        : overBy > 0
          ? t("overLimit", money(overBy))
          : evaluation.verdict === "caution"
            ? t("withinLimitCaution")
            : t("withinLimit");
  const fill = document.querySelector("#limit-fill");
  fill.className = evaluation.verdict;
  fill.style.width =
    evaluation.suggestedMaxUsd > 0
      ? `${Math.min(100, (currentCapital / evaluation.suggestedMaxUsd) * 100)}%`
      : evaluation.suggestedMaxUsd === 0
        ? "100%"
        : "0%";

  const reasons = plainReasons(evidence, evaluation);
  document.querySelector("#plain-reasons").replaceChildren(
    ...reasons.slice(0, 3).map((reason) => el("li", "", reason)),
  );
  const moreReasons = document.querySelector("#more-reasons");
  moreReasons.hidden = reasons.length <= 3;
  moreReasons.textContent = t("moreReasons", reasons.length - 3);

  const hardAvoid = evaluation.avoidReasons.some((reason) => !reason.includes("more than 3x"));
  const canUseMax =
    evaluation.suggestedMaxUsd > 0 &&
    currentCapital > evaluation.suggestedMaxUsd &&
    !hardAvoid &&
    evaluation.verdict !== "reference";
  const useMax = document.querySelector("#use-max-button");
  useMax.hidden = !canUseMax;
  useMax.textContent = t("useMax", money(evaluation.suggestedMaxUsd));
  document.querySelector("#next-action-text").textContent =
    evaluation.verdict === "consider"
      ? t("nextConsider")
      : evaluation.verdict === "reference"
        ? t("nextReference")
        : evaluation.verdict === "avoid"
          ? t("nextAvoid")
          : canUseMax
            ? t("nextCautionOver", money(evaluation.suggestedMaxUsd))
            : t("nextCaution");

  renderCapitalPanel(evidence, evaluation);
  setDefinitionList("#kpi-strip", [
    [t("price"), price(evidence.priceUsd)],
    [t("marketCap"), money(evidence.marketCapUsd, true)],
    [t("fdv"), money(evidence.fdvUsd, true)],
    [t("liquidity"), money(evidence.effectiveLiquidityUsd, true)],
    [t("volume"), money(evidence.volumeH24Usd, true)],
    [t("poolAge"), age(evidence.primaryPool?.ageHours)],
  ]);
  renderChecklist(evidence, evaluation);
  renderCapBars(evidence, evaluation);
  renderHolders(evidence);
  renderDrilldown(evidence, current.solana, evaluation);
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
  document.querySelector("#recent-checks").replaceChildren(
    ...(recent.length ? [el("span", "", t("recent"))] : []),
    ...recent.map((item) => {
      const buttonNode = el("button", "", item.label);
      buttonNode.type = "button";
      buttonNode.title = item.mint;
      buttonNode.addEventListener("click", () => {
        mintInput.value = item.mint;
        analyze({ scroll: true });
      });
      return buttonNode;
    }),
  );
}

async function analyze({ scroll = false } = {}) {
  analyzeController?.abort();
  analyzeController = new AbortController();
  const controller = analyzeController;
  errorBox.hidden = true;
  button.disabled = true;
  document.querySelectorAll("[data-popular-mint]").forEach((item) => { item.disabled = true; });
  setStatus("loading");
  if (!current) loading.hidden = false;
  syncUrl();
  try {
    const params = new URLSearchParams({
      mint: mintInput.value.trim(),
      capital: String(Math.round(currentCapital)),
    });
    const response = await fetch(`/api/analyze?${params}`, { signal: controller.signal });
    const payload = await response.json();
    if (!response.ok) {
      throw new Error(response.status === 400 ? t("invalidMint") : t("analysisFailed"));
    }
    current = payload;
    setStatus("loaded");
    render();
    saveRecent(payload.evidence);
    if (scroll) {
      document.querySelector("#verdict-card").scrollIntoView({ behavior: "smooth", block: "start" });
    }
  } catch (error) {
    if (error?.name === "AbortError") return;
    setStatus("needsAttention");
    errorBox.textContent = error instanceof Error ? error.message : t("analysisFailed");
    errorBox.hidden = false;
    loading.hidden = true;
  } finally {
    if (analyzeController === controller) {
      button.disabled = false;
      document.querySelectorAll("[data-popular-mint]").forEach((item) => { item.disabled = false; });
    }
  }
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  analyze({ scroll: true });
});
capitalInput.addEventListener("input", () => syncCapital(capitalInput.value, "input"));
mintInput.addEventListener("input", () => {
  render();
  renderPopular();
});
document.querySelector("#popular-refresh").addEventListener("click", loadPopular);
document.querySelector("#more-reasons").addEventListener("click", () => {
  const details = document.querySelector("#why-details");
  details.open = true;
  details.scrollIntoView({ behavior: "smooth", block: "start" });
});
document.querySelectorAll("[data-capital]").forEach((chip) => {
  chip.addEventListener("click", () => syncCapital(Number(chip.dataset.capital), "chip"));
});
document.querySelectorAll("[data-lang]").forEach((item) => {
  item.addEventListener("click", () => {
    lang = item.dataset.lang;
    localStorage.setItem("long-tail-risk-gate-lang", lang);
    applyLanguage();
  });
});
document.querySelector("#use-max-button").addEventListener("click", () => {
  if (!current) return;
  const evaluation = evaluateRisk(current.evidence, currentCapital);
  if (evaluation.suggestedMaxUsd > 0) {
    syncCapital(evaluation.suggestedMaxUsd, "chip");
    showToast(t("usedMax", money(evaluation.suggestedMaxUsd)));
  }
});
document.querySelector("#refresh-button").addEventListener("click", analyze);
document.querySelector("#paste-button").addEventListener("click", async () => {
  try {
    mintInput.value = (await navigator.clipboard.readText()).trim();
    mintInput.focus();
  } catch {
    showToast(t("pasteBlocked"));
  }
});
document.querySelector("#copy-mint").addEventListener("click", () => {
  if (current) copyText(current.evidence.mint, t("copiedMint"));
});
document.querySelector("#copy-share").addEventListener("click", () => {
  syncUrl();
  copyText(window.location.href, t("copiedShare"));
});
document.querySelector("#copy-brief").addEventListener("click", () => {
  if (!current) return;
  const evidence = current.evidence;
  const evaluation = evaluateRisk(evidence, currentCapital);
  copyText(
    [
      `Long Tail Risk Gate — ${evidence.symbol || "Token"}`,
      `${t(evaluation.verdict)} · ${t("yourPlan")} ${money(currentCapital)} · ${t("suggestedMax")} ${money(evaluation.suggestedMaxUsd)}`,
      plainReasons(evidence, evaluation).slice(0, 3).join(" "),
      `${window.location.href}`,
    ].join("\n"),
    t("copiedBrief"),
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

applyLanguage();
syncCapital(currentCapital, "init");
loadPopular();
analyze({ scroll: Boolean(initialParams.get("mint")) });
setInterval(updateFreshness, 15_000);
setInterval(() => {
  if (!document.hidden) loadPopular();
}, 60_000);
setInterval(updatePopularTime, 15_000);
