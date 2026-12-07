import { analyzeRecentMove, analyzeTape, estimateEntry, estimateTradeCosts, evaluateRisk } from "./risk.js?v=20261207-risk-gaps";

const presets = {
  bonk: "DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263",
  pippin: "Dfh5DzRgSvvCFDoYc2ciTkMrbDfRKybA4SoFbPmApump",
  ant: "ANTBTZQ1EUuTxUs3tfeampxdqTWPHmwyJmcWj4xoAyNe",
  usdc: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
};

const copy = {
  en: {
    tagline: "Before buying a small Solana token, check whether your capital is too large and what the main risks are.",
    setupTitle: "Check a token",
    ready: "Ready",
    loading: "Loading live data…",
    loaded: "Live data loaded",
    needsAttention: "Needs attention",
    tokenLabel: "Choose a token",
    tokenPlaceholder: "Paste token address",
    paste: "Paste",
    examples: "Popular on Solana right now",
    popularNote: "Live trading activity. Popularity is not safety — tap a token to inspect it.",
    popularRefresh: "Refresh",
    popularLoading: "Loading…",
    popularUpdated: (seconds) => `Updated ${formatAge(seconds)}`,
    popularFallback: "Example tokens",
    popularFallbackNote: "Live popular feed unavailable, so these are static examples.",
    volumeShort: "Vol 24h",
    capitalLabel: "How much do you plan to put in?",
    capitalHelper: "Changing the amount updates the answer instantly.",
    checkRisk: "Check risk",
    answer: "Answer",
    yourPlan: "Your plan",
    suggestedMax: "Market absorption limit",
    reasonsTitle: "Why?",
    nextStep: "Next step",
    copySummary: "Copy summary",
    copyShare: "Copy share URL",
    refresh: "Refresh data",
    whySummary: "Why this rating",
    summaryTab: "Summary",
    reasonsTab: (count) => `Reasons (${count})`,
    dataTab: "Data",
    modalTab: "Capital & Math",
    checklistTab: "Checklist",
    backToSetup: "Check another token",
    glossaryButton: "Terms",
    filterAll: "All",
    resultPanels: "Result pages",
    whySummaryCounts: (serious, caution, limits) => `Why this rating · ${serious} serious · ${caution} caution · ${limits} data limits`,
    turnoverReason: (token, pool) => `Trading value is far larger than the money available for trading (${token} for the token, ${pool} for the main market). Price can move sharply, and fast or bot-driven trading may be involved.`,
    revoked: "Revoked",
    noSpecialRules: "No special rules",
    minimumFunds: "minimum $10,000",
    classicToken: "Standard Solana token",
    token2022: "Token-2022",
    advancedSummary: "Market data & check evidence",
    checklistTitle: "Main checks",
    limitTitle: "How the market limit is calculated",
    snapshotTitle: "Token numbers",
    holdersTitle: "How holdings are spread",
    copyMint: "Copy token address",
    footerData: "Data: CoinGecko · Checked directly on Solana",
    footerNote: "Estimate only — not a price prediction or safety guarantee.",
    recent: "Recent:",
    liveSnapshot: "Live snapshot",
    staleSnapshot: "Stale snapshot — refresh",
    secondsAgo: "s ago",
    ageNow: "just now",
    ageMinutes: (n) => `${n} min ago`,
    ageHours: (n) => `${n} h ago`,
    ageDays: (n) => `${n} d ago`,
    unavailable: "Unavailable",
    consider: "No major blocker found",
    caution: "Be careful",
    avoid: "High risk — avoid",
    reference: "Major token",

    withinLimit: "Your capital does not exceed the market absorption limit. That limit is not a safe or recommended buy size.",
    withinLimitCaution: "Your capital does not exceed the market absorption limit, but other risks still need attention. The limit is not a safe buy size.",
    overLimit: (amount) => `Your capital is ${amount} above the market absorption limit, so it can move the price more easily.`,
    noLimit: "There is not enough reliable data to calculate a market absorption limit.",
    referenceStatus: "This is a major, highly liquid token, so the small-token limit is less relevant.",
    useMax: (amount) => `Use ${amount}`,
    nextConsider: "No major entry blocker was found and your capital fits the market limit. This is still high risk, not a safety guarantee.",
    nextCautionOver: (amount) => `Reduce your capital to ${amount} or less, or wait until more money is available for trading.`,
    nextCaution: "Read the caution reasons above before buying. A smaller size may be safer.",
    nextAvoid: "Skip this token for now. Reducing size does not fix every risk flag.",
    nextReference: "Use this as a comparison. This tool is mainly for smaller, riskier tokens.",
    reasonLiquidityGood: "Enough money appears available for trading at your planned amount.",
    reasonLiquidityThin: "Only a little money is available for trading, so buying or selling could move the price a lot.",
    reasonOverLimit: "Your capital is larger than this market can absorb comfortably.",
    reasonAuthority: "The creator may still be able to create more tokens or freeze wallets. That is a serious control risk.",
    reasonAuthorityGood: "No active power to create more tokens or freeze wallets was detected.",
    reasonConcentration: (value) => `The top 10 wallets hold ${value} of supply, so a few sellers could move the price.`,
    reasonConcentrationGood: "Holder concentration is not above the caution threshold.",
    reasonYoung: "The main trading market is new or its age is unavailable, so the market limit was reduced.",
    reasonDev: (value) => `The creator wallet holds ${value}, so one large sale could pressure the price.`,
    reasonHoneypotUnknown: "A live sell test was not run, so being able to sell is not fully verified.",
    reasonHoneypot: "This token is flagged as hard or impossible to sell. Avoid it.",
    reasonDangerousExtension: "This token has a special rule that can seriously restrict or control transfers.",
    reasonExtensionCheck: "This token has a special transfer rule that needs checking before buying.",
    reasonReference: "This token has deep, active markets compared with long-tail tokens.",
    reasonMissing: "Some important market data is missing, so the result is less certain.",
    reasonRecentDrop: (h1, h24) => `The main pool has dropped sharply recently (1h ${h1}, 24h ${h24}), so entry and exit prices can shift quickly. This is volatility context, not a prediction.`,
    reasonRecentSurge: (h1, h24) => `The main pool has surged sharply recently (1h ${h1}, 24h ${h24}), so entry and exit prices can shift quickly. This is volatility context, not a prediction.`,
    reasonRecentWhipsaw: (h1, h24) => `The main pool has whipsawed sharply recently (1h ${h1}, 24h ${h24}), so entry and exit prices can shift quickly. This is volatility context, not a prediction.`,
    reasonBondingCurve: "This token is still on the launchpad bonding curve, or migration is not confirmed complete. Pre-migration liquidity can be thin and migration can disrupt trading.",
    hardGates: "Serious-risk checks",
    context: "Market context",
    mintAccount: "Token address confirmed",
    confirmed: "Confirmed",
    notConfirmed: "Not confirmed",
    rpcUnavailable: "Direct check unavailable",
    liquidityFloor: "Trading funds",
    authority: "Creator can mint/freeze",
    noneObserved: "Not detected",
    active: "Still active",
    issuerControlled: "Issuer-controlled",
    honeypot: "Sellability check",
    unverified: "Unverified",
    devHolding: "Creator wallet holding",
    sizeVsLimit: "Your capital vs market limit",
    top10: "Top 10 wallets",
    largestUnlabeled: "Largest unnamed wallet",
    poolAge: "Main market age",
    volumeLiquidity: "Trading value vs trading funds",
    recentMove: "Recent pool move",
    recentMoveStates: {
      unavailable: "Unavailable",
      within_range: "No extreme swing",
      sharp_drop: "Sharp drop",
      sharp_surge: "Sharp surge",
      whipsaw: "Sharp whipsaw",
    },
    launchpadStatus: "Launchpad status",
    launchpadStates: {
      graduated: "Graduated from launchpad",
      bonding_curve: "Still on bonding curve",
      not_reported: "Not reported",
    },
    liquidityCap: "From trading funds · 0.5%",
    volumeCap: "From 24h trading · 2%",
    suggestedMaximum: "Market absorption limit",
    plannedCapital: "Your planned capital",
    formulaNote: "The limit uses the smaller of 0.5% of trading funds and 2% of 24-hour trading value, reduced when the main market is under 7 days old or its age is unavailable. It estimates where price may start shifting more; it is not a safe buy size. Bars use a log scale.",
    price: "Price",
    marketCap: "Market value",
    fdv: "Full token value (FDV)",
    liquidity: "Trading funds used",
    volume: "Trading value (24h)",
    holderCount: "Holder count",
    rest: "Rest",
    holderNote: "The largest wallets may include trading-pool funds, exchanges, project treasuries, or contract wallets, so they are not automatically insiders.",
    holdersCaveat: "Unnamed wallets may hold trading-pool funds or belong to a program. Do not assume every unnamed wallet is an insider.",
    notCheckedTitle: "Not checked",
    notCheckedItems: [
      "LP burn/lock status",
      "Wallet bundling, snipers, and insiders",
      "Deployer history",
      "Concentrated-liquidity depth",
      "Live sell-quote simulation",
    ],
    capitalPanelTitle: (amount) => `What ${amount} actually means`,
    simulationBadge: "Snapshot estimate · Not a live price",
    maxLossLine: (amount) => `Maximum loss if the token goes to zero: ${amount} plus fees. Small capital limits dollar loss; it does not reduce rug, dump, or unsellable risk.`,
    smallCapitalWarning: (amount, left) => `Small-ticket fee drag: at ${amount}, fixed network fees and first-time token-account rent take a bigger slice. After a 90% drop only ${left} remains, which may not be worth exiting.`,
    costTitle: "Illustrative buy + sell cost",
    costScenario: { low: "Low", typical: "Typical", high: "High" },
    costAssumption: (fee, fixed) => `${fee}% per side + ${fixed} total network/priority`,
    costTotal: (amount, pct) => `~${amount} (${pct}%)`,
    breakEven: (pct) => `Price must rise +${pct}% to break even`,
    costNote: "The high scenario is not a cost ceiling. Actual pool fee is not checked. These fee scenarios exclude live slippage, MEV, wallet/bot fees, and token transfer taxes; downside cards separately add a rough size-impact estimate. A first buy may also lock about 0.002 SOL in refundable token-account rent.",
    downsideTitle: "If price drops (estimated after typical round-trip fees and rough impact)",
    downsideLeft: (loss, left) => `-${loss} · left ${left}`,
    downsideTotal: (loss) => `-${loss} · total loss`,
    downsideNoRecovery: "remaining estimate is too small to recover from",
    downsideNote: "Estimate only, not a quote. Real crash slippage is often worse, especially if liquidity is withdrawn.",

    analysisTitle: (amount) => `Summary for your ${amount}`,

    blindSpots: "Not checked: linked/bundled wallets, whether pool funds can be withdrawn, creator history, and the live buy/sell price. Not checked does not mean safe.",
    beginnerCapitalWithin: (limit, capital) => `Your capital does not exceed the market absorption limit (${limit}), but that does not make it safe. Worst case, you can lose 100% (${capital}) plus fees.`,
    beginnerCapitalOver: (limit, capital) => `Your capital is too large for this market. Its absorption limit is about ${limit}. Worst case, you can lose 100% (${capital}) plus fees.`,
    beginnerCapitalUnknown: (capital) => `The market limit could not be calculated from reliable data. Worst case, you can lose 100% (${capital}) plus fees.`,
    beginnerCapitalReference: (capital) => `This is a major token, so the small-token market limit is less relevant. Worst case, you can still lose 100% (${capital}) plus fees.`,
    beginnerCapitalHardAvoid: (capital) => `A serious structural risk was found, so do not use a market limit to justify buying. Worst case, you can lose 100% (${capital}) plus fees.`,
    noSafeLimit: "Do not use",
    statusHardAvoid: "A serious structural risk was found. A smaller amount does not make this token suitable.",
    beginnerPrice: (now, symbol, after) => `Example estimate, not a live price: you would get about ${now} ${symbol} now. If price rises 50% before your transaction lands, you would get about ${after} ${symbol}. Being able to buy does not guarantee an easy sale near the same price.`,
    beginnerPriceUnknown: "The token amount could not be estimated from the available price. Being able to buy does not guarantee an easy sale near the same price.",
    beginnerTurnoverHigh: (turnover) => `Pool funds turned over ${turnover}× in 24 hours — very fast. That can mean real demand, or the same wallets trading repeatedly. Do not treat it as a reason to buy.`,
    beginnerTurnoverRepeated: (turnover) => `Pool funds turned over ${turnover}× in 24 hours. There are signs the same wallets trade repeatedly, so volume may look busier than it really is. Not a buy signal.`,
    beginnerTurnover: (turnover) => `Pool funds turned over ${turnover}× in 24 hours. This describes activity only, not a buy signal.`,
    beginnerTurnoverUnknown: "Pool turnover could not be computed from the available data. This is not a buy signal.",
    beginnerRecentMoveCaution: (state, h1, h6, h24) => `Recent move: ${state} (1h ${h1}, 6h ${h6}, 24h ${h24}) — prices can shift quickly.`,
    beginnerRecentMoveCalm: (h1, h6, h24) => `Recent move: 1h ${h1}, 6h ${h6}, 24h ${h24} (no extreme swing).`,
    beginnerRecentMoveUnavailable: "Recent pool move is unavailable, so extreme-swing context could not be checked.",
    beginnerControl: (top10) => `The 10 largest visible wallets hold ${top10}. Linked/bundled wallets are not checked, so real control could be greater.`,
    beginnerControlDev: (top10, dev) => `The 10 largest visible wallets hold ${top10}, and the labeled creator wallet holds ${dev}. Linked/bundled wallets are not checked, so real control could be greater.`,
    glossarySummary: "What do these terms mean?",
    glossary: [
      ["Market absorption limit", "A rough ceiling based on market size. Above it, your capital can move price more easily; it is not a safe buy size."],
      ["Pool", "The place where buyers and sellers trade this token. A small pool means price can move sharply."],
      ["Liquidity", "Money available in the pool for buying and selling. Less liquidity makes exiting harder."],
      ["Volume", "The value traded over a period. High volume does not mean price will rise."],
      ["Slippage", "The gap between the price you saw and the price you actually get."],
      ["Bundle", "Several wallets controlled by the same person or group. They can look separate while acting together."],
      ["LP burn/lock", "Whether pool funds are permanently removed or locked. If not, they may be withdrawn. (Not checked automatically by this app — see the not-checked list.)"],
      ["Mint/freeze", "Creator powers to make more tokens or freeze wallets. Either can seriously harm holders."],
      ["Honeypot", "A token that is easy to buy but hard or impossible to sell."],
      ["FDV / market cap", "Valuation estimates. A high valuation with little trading money can fall very fast."],
      ["Token-2022", "A Solana token type with extra rules, such as transfer fees or special controls."],
      ["Bonding curve / graduation", "Some launchpad tokens trade on a bonding curve before migrating to a DEX pool. Still being on the curve can mean thinner liquidity and migration disruption; graduating does not mean low risk."],
    ],
    marketTab: "Numbers",
    entryTitle: "1. If price moves before you enter",
    entrySummary: (tokens, symbol, velocity) => `Snapshot ≈ ${tokens} ${symbol} · tape ${velocity}`,
    snapshotPrice: "Snapshot price",
    snapshotTokens: "Tokens at snapshot",
    velocity: "How fast price is moving",
    velocityLabels: { unknown: "unknown", calm: "calm", active: "active", fast: "fast", extreme: "extreme" },
    entryScenario: (rise, tokens, symbol, fewer) => `Price +${rise}% before fill → ≈ ${tokens} ${symbol} (${fewer}% fewer)`,
    entrySnapshotScenario: (tokens, symbol) => `Price unchanged → ≈ ${tokens} ${symbol}`,
    entryNote: "Illustrative snapshot math before pool fees and your own size impact. CoinGecko data can lag the pool; this is not a live Jupiter quote. Example: receiving 4 instead of 10 tokens means fill price rose about +150%.",
    slippageNote: "Three different things: other traders can move price before your transaction lands; your own order can move the pool; slippage tolerance is only the worst price your wallet accepts before the swap fails.",
    tapeTitle: "2. Recent trading activity",
    tapeSummary: (pace, velocity) => `Volume pace ${pace} · price speed ${velocity}`,
    paceLabels: { unknown: "unknown", accelerating: "accelerating", steady: "steady", fading: "fading" },
    windowLabels: { m5: "5m", m15: "15m", m30: "30m", h1: "1h", h6: "6h", h24: "24h" },
    priceChange: "Price",
    volumeWindow: "Primary-pool volume",
    buyTxShare: "Buy share of transaction count (1h)",
    buyerShare: "Buyer share of wallets (1h)",
    uniqueTraders: "Wallets that traded (1h)",
    averageTrade: "Average transaction value (1h)",
    txPerTrader: "Transactions per wallet (1h)",
    volumePace: "Activity vs 24h pattern",
    tapeFlags: {
      "repeat-wallets": "Repeat-wallet flow is high; bots or active traders may dominate.",
      "micro-transactions": "Many tiny trades; possible bump-bot pattern.",
      "high-turnover": "Volume is very high versus liquidity; churn or wash volume is possible.",
      "count-divergence": "Buy transaction share and buyer wallet share diverge; a few wallets may be splitting trades.",
    },
    tapeNote: "Primary pool only. Descriptive only — not a pump prediction. Buy/sell data here is transaction and wallet counts, not buy/sell USD flow; small bot trades can skew count share. Unique traders are wallet addresses, not unique people; bots and bundles can rotate wallets.",

    downsideSectionTitle: "3. If price falls, how much could you lose?",
    downsideSummary: (amount) => `Maximum loss ${amount} plus any external fees · cards include typical round-trip estimate`,
    recoveryNeeded: (pct) => `Needs +${pct}% to recover`,
    honeypotMetric: "Hard-to-sell warning",
    tokenProgram: "Special token rules",
    copiedMint: "Token address copied.",
    copiedShare: "Share URL copied.",
    copiedBrief: "Summary copied.",
    copyFailed: "Copy failed — select and copy manually.",
    pasteBlocked: "Clipboard paste was blocked by the browser.",
    invalidMint: "Enter a valid Solana token address.",
    analysisFailed: "Live data could not be loaded. Please try again shortly.",
    noCapNeeded: "No cap needed",
    moreReasons: (count) => `+${count} more points — see Why this rating`,
    staleAnswer: "Token changed — press Check risk to update this answer.",
    usedMax: (amount) => `Plan updated to ${amount}.`,
    openSolscan: "Open in Solscan ↗",
    topPools: "Trading markets",
    topHolders: "Largest accounts",
    dataRpc: "Check evidence",
    auditLiquidity: "Trading funds & activity",
    auditHolders: "Holders & token controls",
    auditSolana: "Direct Solana check",
    reserve: "Trading funds",
    volume24h: "Trading value (24h)",
    ageLabel: "Market age",

    link: "Link",
    rank: "No.",
    holder: "Account",
    label: "Type",
    share: "Share",
    value: "Value",
    unlabeled: "Unnamed",
    unnamedPool: "Unnamed market",
    effectiveLiquidity: "Trading funds used",
    totalReserve: "Total trading funds reported",
    primaryPool: "Main trading market",
    primaryPoolReserve: "Funds in main market",
    volumeUsed: "Trading value used (24h)",
    volumeLiquidityRatio: "Trading value vs funds",
    primaryPoolAge: "Main market age",
    poolsReturned: "Markets found",
    launchpadEvidence: "Launchpad status",
    top10Raw: "Held by 10 largest wallets",
    mintAuthorityCg: "Can create more tokens? (CoinGecko)",
    freezeAuthorityCg: "Can freeze wallets? (CoinGecko)",
    gtScore: "CoinGecko external score (not used)",
    holderUpdated: "Holder data last updated",
    mintExists: "Token address confirmed",
    ownerProgram: "Token type",
    mintAuthority: "Wallet that can create tokens",
    freezeAuthority: "Wallet that can freeze wallets",

    rawSupply: "Total token supply",
    extensions: "Special token rules",
    rpcSlot: "Checked at Solana slot",
    yes: "Yes",
    no: "No",
    unknown: "Unknown",
    noneDetected: "None detected",
    avoidLabel: "Serious risks",
    cautionLabel: "Be careful",
    dataNoteLabel: "Data limitations",
    sourceLine: "Sources: CoinGecko for market and holder data; Solana directly for token controls. A live sell test was not run.",
    language: "Language",
    exampleTokens: "Example tokens",
    recentChecks: "Recent checks",
    quickAmounts: "Quick amounts",
    loadingData: "Loading live data",
    holderDistribution: "Holder distribution",
    evidenceTabs: "Market data tabs",
  },
  id: {
    tagline: "Sebelum membeli token Solana kecil, cek apakah modalmu terlalu besar dan apa risiko utamanya.",
    setupTitle: "Cek token",
    ready: "Siap",
    loading: "Mengambil data langsung…",
    loaded: "Data langsung dimuat",
    needsAttention: "Perlu perhatian",
    tokenLabel: "Pilih token",
    tokenPlaceholder: "Tempel alamat token",
    paste: "Tempel",
    examples: "Populer di Solana saat ini",
    popularNote: "Aktivitas jual-beli langsung. Populer bukan berarti aman — ketuk token untuk memeriksanya.",
    popularRefresh: "Perbarui",
    popularLoading: "Memuat…",
    popularUpdated: (seconds) => `Diperbarui ${formatAge(seconds)}`,
    popularFallback: "Contoh token",
    popularFallbackNote: "Data populer langsung tidak tersedia, jadi ini contoh statis.",
    volumeShort: "Volume 24 jam",
    capitalLabel: "Berapa modal yang mau kamu masukkan?",
    capitalHelper: "Mengubah nominal langsung memperbarui jawaban.",
    checkRisk: "Cek risiko",
    answer: "Jawaban",
    yourPlan: "Rencana kamu",
    suggestedMax: "Batas daya serap pasar",
    reasonsTitle: "Kenapa?",
    nextStep: "Langkah berikutnya",
    copySummary: "Salin ringkasan",
    copyShare: "Salin URL",
    refresh: "Perbarui data",
    whySummary: "Alasan penilaian",
    summaryTab: "Ringkasan",
    reasonsTab: (count) => `Alasan (${count})`,
    dataTab: "Data",
    modalTab: "Modal & Hitungan",
    checklistTab: "Ceklis",
    backToSetup: "Cek token lain",
    glossaryButton: "Istilah",
    filterAll: "Semua",
    resultPanels: "Halaman laporan",
    whySummaryCounts: (serious, caution, limits) => `Alasan penilaian · ${serious} serius · ${caution} waspada · ${limits} batas data`,
    turnoverReason: (token, pool) => `Nilai transaksi jauh lebih besar dari dana yang tersedia untuk jual-beli (${token} untuk token, ${pool} untuk pasar utama). Harga bisa bergerak tajam, dan mungkin ada perdagangan sangat cepat atau bot.`,
    revoked: "Dicabut",
    noSpecialRules: "Tidak ada aturan khusus",
    minimumFunds: "minimal $10.000",
    classicToken: "Token Solana standar",
    token2022: "Token-2022",
    advancedSummary: "Data pasar & bukti pemeriksaan",
    checklistTitle: "Pemeriksaan utama",
    limitTitle: "Cara batas pasar dihitung",
    snapshotTitle: "Angka token",
    holdersTitle: "Sebaran pemegang",
    copyMint: "Salin alamat token",
    footerData: "Data: CoinGecko · Dicek langsung di Solana",
    footerNote: "Hanya perkiraan — bukan prediksi harga atau jaminan aman.",
    recent: "Terakhir:",
    liveSnapshot: "Data langsung",
    staleSnapshot: "Data sudah lama — perbarui",
    secondsAgo: " detik lalu",
    ageNow: "baru saja",
    ageMinutes: (n) => `${n} mnt lalu`,
    ageHours: (n) => `${n} jam lalu`,
    ageDays: (n) => `${n} hari lalu`,
    unavailable: "Tidak tersedia",
    consider: "Belum terlihat hambatan besar",
    caution: "Hati-hati",
    avoid: "Risiko tinggi — hindari",
    reference: "Token besar",

    withinLimit: "Modalmu tidak melewati batas daya serap pasar. Batas itu bukan ukuran beli yang aman atau disarankan.",
    withinLimitCaution: "Modalmu tidak melewati batas daya serap pasar, tetapi ada risiko lain yang perlu diperhatikan. Batas itu bukan ukuran beli yang aman.",
    overLimit: (amount) => `Modalmu ${amount} di atas batas daya serap pasar, jadi lebih mudah menggeser harga.`,
    noLimit: "Data yang cukup andal belum tersedia untuk menghitung batas daya serap pasar.",
    referenceStatus: "Ini token besar yang sangat likuid, jadi batas token kecil kurang relevan.",
    useMax: (amount) => `Pakai ${amount}`,
    nextConsider: "Belum terlihat hambatan masuk besar dan modalmu cocok dengan batas pasar. Ini tetap berisiko tinggi, bukan jaminan aman.",
    nextCautionOver: (amount) => `Turunkan modal ke ${amount} atau kurang, atau tunggu sampai dana jual-beli lebih besar.`,
    nextCaution: "Baca alasan kehati-hatian di atas sebelum membeli. Nominal lebih kecil mungkin lebih aman.",
    nextAvoid: "Lewati token ini dulu. Mengecilkan nominal tidak memperbaiki semua risiko.",
    nextReference: "Pakai ini sebagai pembanding. Alat ini terutama untuk token kecil yang lebih berisiko.",
    reasonLiquidityGood: "Dana yang tersedia untuk jual-beli terlihat cukup untuk nominal rencanamu.",
    reasonLiquidityThin: "Dana jual-belinya sedikit, jadi membeli atau menjual bisa menggerakkan harga cukup besar.",
    reasonOverLimit: "Modalmu lebih besar daripada yang sanggup diserap pasar ini dengan nyaman.",
    reasonAuthority: "Pembuatnya mungkin masih bisa membuat token baru atau membekukan dompet. Itu risiko kontrol yang serius.",
    reasonAuthorityGood: "Tidak terdeteksi kuasa aktif untuk membuat token baru atau membekukan dompet.",
    reasonConcentration: (value) => `10 pemegang terbesar memegang ${value} suplai, jadi sedikit penjual bisa menggerakkan harga.`,
    reasonConcentrationGood: "Konsentrasi pemegang tidak melewati ambang kehati-hatian.",
    reasonYoung: "Pasar jual-beli utamanya masih baru atau usianya tidak tersedia, jadi batas pasar dikurangi.",
    reasonDev: (value) => `Dompet pembuatnya memegang ${value}, jadi satu penjualan besar bisa menekan harga.`,
    reasonHoneypotUnknown: "Tes jual langsung belum dijalankan, jadi kemampuan menjual belum terverifikasi penuh.",
    reasonHoneypot: "Token ini terdeteksi sulit atau tidak bisa dijual. Hindari.",
    reasonDangerousExtension: "Token ini punya aturan khusus yang bisa sangat membatasi atau mengontrol transfer.",
    reasonExtensionCheck: "Token ini punya aturan transfer khusus yang perlu diperiksa sebelum membeli.",
    reasonReference: "Token ini punya pasar yang dalam dan aktif dibanding token long-tail.",
    reasonMissing: "Sebagian data pasar penting tidak tersedia, jadi hasilnya kurang pasti.",
    reasonRecentDrop: (h1, h24) => `Pool utama baru turun tajam (1 jam ${h1}, 24 jam ${h24}), jadi harga masuk dan keluar bisa bergeser cepat. Ini konteks volatilitas, bukan prediksi.`,
    reasonRecentSurge: (h1, h24) => `Pool utama baru naik tajam (1 jam ${h1}, 24 jam ${h24}), jadi harga masuk dan keluar bisa bergeser cepat. Ini konteks volatilitas, bukan prediksi.`,
    reasonRecentWhipsaw: (h1, h24) => `Pool utama baru berayun tajam dua arah (1 jam ${h1}, 24 jam ${h24}), jadi harga masuk dan keluar bisa bergeser cepat. Ini konteks volatilitas, bukan prediksi.`,
    reasonBondingCurve: "Token ini masih di bonding curve launchpad, atau migrasinya belum terkonfirmasi selesai. Likuiditas sebelum migrasi bisa tipis dan migrasi bisa mengganggu perdagangan.",
    hardGates: "Pemeriksaan risiko serius",
    context: "Konteks pasar",
    mintAccount: "Alamat token terkonfirmasi",
    confirmed: "Terkonfirmasi",
    notConfirmed: "Tidak terkonfirmasi",
    rpcUnavailable: "Pemeriksaan langsung tidak tersedia",
    liquidityFloor: "Dana jual-beli",
    authority: "Pembuat bisa mint/freeze",
    noneObserved: "Tidak terdeteksi",
    active: "Masih aktif",
    issuerControlled: "Dikontrol penerbit",
    honeypot: "Cek bisa dijual",
    unverified: "Belum terverifikasi",
    devHolding: "Kepemilikan dompet pembuat",
    sizeVsLimit: "Modalmu vs batas pasar",
    top10: "10 pemegang terbesar",
    largestUnlabeled: "Dompet tanpa nama terbesar",
    poolAge: "Usia pasar utama",
    volumeLiquidity: "Nilai transaksi vs dana jual-beli",
    recentMove: "Pergerakan pool terbaru",
    recentMoveStates: {
      unavailable: "Tidak tersedia",
      within_range: "Tidak ada ayunan ekstrem",
      sharp_drop: "Turun tajam",
      sharp_surge: "Naik tajam",
      whipsaw: "Berayun tajam",
    },
    launchpadStatus: "Status launchpad",
    launchpadStates: {
      graduated: "Sudah lulus dari launchpad",
      bonding_curve: "Masih di bonding curve",
      not_reported: "Tidak dilaporkan",
    },
    liquidityCap: "Dari dana jual-beli · 0,5%",
    volumeCap: "Dari transaksi 24 jam · 2%",
    suggestedMaximum: "Batas daya serap pasar",
    plannedCapital: "Modal rencana kamu",
    formulaNote: "Batasnya memakai angka yang lebih kecil antara 0,5% dana jual-beli dan 2% nilai transaksi 24 jam, lalu dikurangi jika pasar utama berusia kurang dari 7 hari atau usianya tidak tersedia. Ini perkiraan titik harga mulai lebih mudah bergeser, bukan ukuran beli yang aman. Bar memakai skala log.",
    price: "Harga",
    marketCap: "Nilai pasar",
    fdv: "Nilai penuh token (FDV)",
    liquidity: "Dana jual-beli yang dipakai",
    volume: "Nilai transaksi (24 jam)",
    holderCount: "Jumlah pemegang",
    rest: "Sisanya",
    holderNote: "Dompet terbesar bisa berisi dana pool jual-beli, bursa, kas proyek, atau dompet kontrak, jadi belum tentu orang dalam.",
    holdersCaveat: "Dompet tanpa nama bisa berisi dana pool jual-beli atau milik program. Jangan anggap semuanya dompet orang dalam.",
    notCheckedTitle: "Belum diperiksa",
    notCheckedItems: [
      "Status LP dibakar/dikunci",
      "Bundle dompet, sniper, dan orang dalam",
      "Riwayat pembuat token",
      "Kedalaman likuiditas terkonsentrasi",
      "Simulasi kuotasi jual langsung",
    ],
    capitalPanelTitle: (amount) => `Arti modal ${amount} ini`,
    simulationBadge: "Estimasi data saat ini · Bukan harga langsung",
    maxLossLine: (amount) => `Rugi maksimal jika token jadi nol: ${amount} ditambah biaya. Modal kecil hanya membatasi rugi dalam dolar; risiko rug, dump, atau gagal jual tidak berkurang.`,
    smallCapitalWarning: (amount, left) => `Biaya terasa besar di modal kecil: pada ${amount}, biaya jaringan tetap dan sewa akun token pertama memakan porsi lebih besar. Setelah turun 90%, sisa hanya ${left} dan mungkin tidak sebanding dengan biaya keluar.`,
    costTitle: "Simulasi biaya beli + jual",
    costScenario: { low: "Rendah", typical: "Umum", high: "Tinggi" },
    costAssumption: (fee, fixed) => `${fee}% per sisi + total ${fixed} jaringan/prioritas`,
    costTotal: (amount, pct) => `~${amount} (${pct}%)`,
    breakEven: (pct) => `Harga harus naik +${pct}% agar impas`,
    costNote: "Skenario tinggi bukan batas maksimum biaya. Biaya pool sebenarnya belum diperiksa. Skenario biaya ini belum termasuk slippage nyata, MEV, biaya dompet/bot, dan pajak transfer token; kartu downside menambahkan perkiraan kasar dampak ukuran modal. Pembelian pertama juga bisa menahan sekitar 0,002 SOL sebagai sewa akun token yang dapat kembali.",
    downsideTitle: "Jika harga turun (perkiraan setelah biaya beli+jual umum dan dampak kasar)",
    downsideLeft: (loss, left) => `-${loss} · sisa ${left}`,
    downsideTotal: (loss) => `-${loss} · hilang semua`,
    downsideNoRecovery: "sisa perkiraannya terlalu kecil untuk pulih",
    downsideNote: "Hanya perkiraan, bukan kuotasi. Slippage saat crash nyata sering lebih buruk, apalagi jika likuiditas ditarik.",

    analysisTitle: (amount) => `Ringkasan untuk modal ${amount} kamu`,

    blindSpots: "Belum diperiksa: dompet terhubung/bundle, apakah dana pool bisa ditarik, riwayat pembuat, dan harga beli/jual langsung. Belum diperiksa bukan berarti aman.",
    beginnerCapitalWithin: (limit, capital) => `Modalmu tidak melewati batas daya serap pasar (${limit}), tetapi itu tidak berarti aman. Risiko terburuk tetap rugi 100% (${capital}) ditambah biaya.`,
    beginnerCapitalOver: (limit, capital) => `Modalmu terlalu besar untuk pasar ini. Batas daya serapnya sekitar ${limit}. Risiko terburuk tetap rugi 100% (${capital}) ditambah biaya.`,
    beginnerCapitalUnknown: (capital) => `Batas pasar belum bisa dihitung dari data yang andal. Risiko terburuk tetap rugi 100% (${capital}) ditambah biaya.`,
    beginnerCapitalReference: (capital) => `Ini token besar, jadi batas pasar token kecil kurang relevan. Risiko terburuk tetap rugi 100% (${capital}) ditambah biaya.`,
    beginnerCapitalHardAvoid: (capital) => `Ada risiko struktural serius, jadi jangan pakai batas pasar sebagai alasan membeli. Risiko terburuk tetap rugi 100% (${capital}) ditambah biaya.`,
    noSafeLimit: "Jangan dipakai",
    statusHardAvoid: "Ada risiko struktural serius. Nominal yang lebih kecil tidak membuat token ini layak dibeli.",
    beginnerPrice: (now, symbol, after) => `Contoh estimasi, bukan harga langsung: sekarang kamu dapat sekitar ${now} ${symbol}. Kalau harga naik 50% sebelum transaksimu masuk, kamu hanya dapat sekitar ${after} ${symbol}. Bisa membeli tidak menjamin mudah menjual di harga yang dekat.`,
    beginnerPriceUnknown: "Jumlah token belum bisa diperkirakan dari harga yang tersedia. Bisa membeli tidak menjamin mudah menjual di harga yang dekat.",
    beginnerTurnoverHigh: (turnover) => `Dana di pool berputar ${turnover}× dalam 24 jam — sangat cepat. Bisa ramai sungguhan, bisa juga dompet yang sama bertransaksi berulang. Jangan jadikan alasan beli.`,
    beginnerTurnoverRepeated: (turnover) => `Dana di pool berputar ${turnover}× dalam 24 jam. Ada tanda dompet yang sama bertransaksi berulang, jadi volume bisa terlihat lebih ramai dari aslinya. Bukan sinyal beli.`,
    beginnerTurnover: (turnover) => `Dana di pool berputar ${turnover}× dalam 24 jam. Ini gambaran aktivitas saja, bukan sinyal beli.`,
    beginnerTurnoverUnknown: "Perputaran dana di pool belum bisa dihitung dari data yang ada. Ini bukan sinyal beli.",
    beginnerRecentMoveCaution: (state, h1, h6, h24) => `Pergerakan terbaru: ${state} (1 jam ${h1}, 6 jam ${h6}, 24 jam ${h24}) — harga bisa bergeser cepat.`,
    beginnerRecentMoveCalm: (h1, h6, h24) => `Pergerakan terbaru: 1 jam ${h1}, 6 jam ${h6}, 24 jam ${h24} (tidak ada ayunan ekstrem).`,
    beginnerRecentMoveUnavailable: "Pergerakan pool terbaru tidak tersedia, jadi konteks ayunan ekstrem belum bisa diperiksa.",
    beginnerControl: (top10) => `10 dompet terbesar yang terlihat memegang ${top10}. Dompet terhubung/bundle belum diperiksa, jadi penguasaan sebenarnya bisa lebih besar.`,
    beginnerControlDev: (top10, dev) => `10 dompet terbesar yang terlihat memegang ${top10}, dan dompet pembuat terlabel memegang ${dev}. Dompet terhubung/bundle belum diperiksa, jadi penguasaan sebenarnya bisa lebih besar.`,
    glossarySummary: "Apa arti istilah-istilah ini?",
    glossary: [
      ["Batas daya serap pasar", "Perkiraan batas atas berdasarkan ukuran pasar. Di atasnya, modalmu lebih mudah menggeser harga; ini bukan ukuran beli yang aman."],
      ["Pool", "Tempat orang membeli dan menjual token ini. Pool kecil membuat harga mudah bergerak tajam."],
      ["Likuiditas", "Dana yang tersedia di pool untuk jual-beli. Likuiditas kecil membuat keluar lebih sulit."],
      ["Volume", "Nilai transaksi dalam periode tertentu. Volume besar tidak berarti harga akan naik."],
      ["Slippage", "Selisih antara harga yang kamu lihat dan harga yang benar-benar kamu dapat."],
      ["Bundle", "Beberapa dompet yang dikendalikan orang atau kelompok yang sama. Terlihat terpisah, tetapi bisa bergerak bersama."],
      ["LP dibakar/dikunci", "Apakah dana pool dihilangkan permanen atau dikunci. Jika tidak, dana itu mungkin ditarik. (Tidak dicek otomatis oleh aplikasi ini — lihat daftar 'Belum diperiksa'.)"],
      ["Mint/freeze", "Kuasa pembuat untuk membuat token baru atau membekukan dompet. Keduanya bisa sangat merugikan pemegang."],
      ["Honeypot", "Token yang mudah dibeli, tetapi sulit atau tidak bisa dijual."],
      ["FDV / kapitalisasi pasar", "Perkiraan nilai token. Nilai besar dengan dana jual-beli kecil bisa jatuh sangat cepat."],
      ["Token-2022", "Jenis token Solana dengan aturan tambahan, misalnya biaya transfer atau kontrol khusus."],
      ["Bonding curve / graduation", "Sebagian token launchpad diperdagangkan di bonding curve sebelum migrasi ke pool DEX. Masih di kurva bisa berarti likuiditas lebih tipis dan gangguan migrasi; sudah lulus pun tidak berarti risiko rendah."],
    ],
    marketTab: "Angka",
    entryTitle: "1. Jika harga bergerak sebelum kamu masuk",
    entrySummary: (tokens, symbol, velocity) => `Data saat ini ≈ ${tokens} ${symbol} · kecepatan harga ${velocity}`,
    snapshotPrice: "Harga saat data diambil",
    snapshotTokens: "Token pada harga saat ini",
    velocity: "Seberapa cepat harga bergerak",
    velocityLabels: { unknown: "tidak diketahui", calm: "tenang", active: "aktif", fast: "cepat", extreme: "ekstrem" },
    entryScenario: (rise, tokens, symbol, fewer) => `Harga naik +${rise}% sebelum transaksi masuk → ≈ ${tokens} ${symbol} (${fewer}% lebih sedikit)`,
    entrySnapshotScenario: (tokens, symbol) => `Harga tidak berubah → ≈ ${tokens} ${symbol}`,
    entryNote: "Simulasi dari data saat ini, sebelum biaya pool dan dampak ukuran modal kamu sendiri. Data CoinGecko bisa tertinggal dari pool; ini bukan kuotasi Jupiter langsung. Contoh: menerima 4 dari yang seharusnya 10 token berarti harga saat transaksi masuk naik sekitar +150%.",
    slippageNote: "Ada tiga hal berbeda: trader lain bisa menggerakkan harga sebelum transaksimu masuk; order kamu sendiri bisa menggerakkan pool; toleransi slippage hanya batas harga terburuk yang diterima dompet sebelum transaksi gagal.",
    tapeTitle: "2. Aktivitas transaksi terbaru",
    tapeSummary: (pace, velocity) => `Kecepatan volume ${pace} · kecepatan harga ${velocity}`,
    paceLabels: { unknown: "tidak diketahui", accelerating: "meningkat", steady: "stabil", fading: "melemah" },
    windowLabels: { m5: "5 menit", m15: "15 menit", m30: "30 menit", h1: "1 jam", h6: "6 jam", h24: "24 jam" },
    priceChange: "Harga",
    volumeWindow: "Volume pool utama",
    buyTxShare: "Porsi beli dari jumlah transaksi (1 jam)",
    buyerShare: "Porsi pembeli dari dompet (1 jam)",
    uniqueTraders: "Dompet yang bertransaksi (1 jam)",
    averageTrade: "Rata-rata nilai transaksi (1 jam)",
    txPerTrader: "Transaksi per dompet (1 jam)",
    volumePace: "Aktivitas vs pola 24 jam",
    tapeFlags: {
      "repeat-wallets": "Arus dompet berulang tinggi; bot atau trader sangat aktif mungkin mendominasi.",
      "micro-transactions": "Banyak transaksi sangat kecil; mungkin pola bump bot.",
      "high-turnover": "Volume sangat tinggi dibanding likuiditas; mungkin perputaran cepat atau volume palsu.",
      "count-divergence": "Porsi transaksi beli dan porsi dompet pembeli berbeda jauh; sedikit dompet mungkin memecah transaksi.",
    },
    tapeNote: "Hanya pool utama. Gambaran aktivitas terbaru — bukan prediksi pump. Data beli/jual di sini adalah jumlah transaksi dan dompet, bukan aliran dolar beli/jual; transaksi bot kecil bisa menggeser porsi jumlah. Trader unik berarti alamat dompet unik, bukan orang unik; bot dan bundle bisa berganti dompet.",

    downsideSectionTitle: "3. Kalau harga turun, rugi berapa?",
    downsideSummary: (amount) => `Rugi maksimal ${amount} ditambah biaya eksternal · kartu sudah termasuk perkiraan beli+jual umum`,
    recoveryNeeded: (pct) => `Butuh naik +${pct}% untuk pulih`,
    honeypotMetric: "Peringatan sulit dijual",
    tokenProgram: "Aturan khusus token",
    copiedMint: "Alamat token disalin.",
    copiedShare: "URL disalin.",
    copiedBrief: "Ringkasan disalin.",
    copyFailed: "Gagal menyalin — salin manual saja.",
    pasteBlocked: "Browser memblokir tempel dari papan klip.",
    invalidMint: "Masukkan alamat token Solana yang valid.",
    analysisFailed: "Data langsung gagal dimuat. Coba lagi sebentar lagi.",
    noCapNeeded: "Tanpa batas",
    moreReasons: (count) => `+${count} poin lain — lihat Alasan penilaian`,
    staleAnswer: "Token berubah — tekan Cek risiko untuk memperbarui jawaban ini.",
    usedMax: (amount) => `Nominal diperbarui menjadi ${amount}.`,
    openSolscan: "Buka di Solscan ↗",
    topPools: "Pasar jual-beli",
    topHolders: "Akun terbesar",
    dataRpc: "Bukti pemeriksaan",
    auditLiquidity: "Dana jual-beli & aktivitas",
    auditHolders: "Pemegang & kontrol token",
    auditSolana: "Pemeriksaan langsung di Solana",
    reserve: "Dana jual-beli",
    volume24h: "Nilai transaksi (24 jam)",
    ageLabel: "Usia pasar",

    link: "Tautan",
    rank: "No.",
    holder: "Akun",
    label: "Jenis",
    share: "Porsi",
    value: "Nilai",
    unlabeled: "Tanpa nama",
    unnamedPool: "Pasar tanpa nama",
    effectiveLiquidity: "Dana jual-beli yang dipakai",
    totalReserve: "Total dana jual-beli tercatat",
    primaryPool: "Pasar jual-beli utama",
    primaryPoolReserve: "Dana di pasar utama",
    volumeUsed: "Nilai transaksi yang dipakai (24 jam)",
    volumeLiquidityRatio: "Nilai transaksi vs dana",
    primaryPoolAge: "Usia pasar utama",
    poolsReturned: "Pasar ditemukan",
    launchpadEvidence: "Status launchpad",
    top10Raw: "Dipegang 10 dompet terbesar",
    mintAuthorityCg: "Bisa membuat token baru? (CoinGecko)",
    freezeAuthorityCg: "Bisa membekukan dompet? (CoinGecko)",
    gtScore: "Skor eksternal CoinGecko (tidak dipakai)",
    holderUpdated: "Data pemegang terakhir diperbarui",
    mintExists: "Alamat token terkonfirmasi",
    ownerProgram: "Jenis token",
    mintAuthority: "Dompet yang bisa membuat token",
    freezeAuthority: "Dompet yang bisa membekukan",

    rawSupply: "Total suplai token",
    extensions: "Aturan khusus token",
    rpcSlot: "Slot saat pemeriksaan",
    yes: "Ya",
    no: "Tidak",
    unknown: "Tidak diketahui",
    noneDetected: "Tidak terdeteksi",
    avoidLabel: "Risiko serius",
    cautionLabel: "Perlu diwaspadai",
    dataNoteLabel: "Keterbatasan data",
    sourceLine: "Sumber: CoinGecko untuk data pasar dan pemegang; Solana langsung untuk kontrol token. Tes jual langsung belum dijalankan.",
    language: "Bahasa",
    exampleTokens: "Contoh token",
    recentChecks: "Pemeriksaan terakhir",
    quickAmounts: "Nominal cepat",
    loadingData: "Memuat data langsung",
    holderDistribution: "Distribusi pemegang",
    evidenceTabs: "Tab data pasar",
  },
};

const form = document.querySelector("#analyze-form");
const mintInput = document.querySelector("#mint");
const capitalInput = document.querySelector("#capital");
const button = document.querySelector("#analyze-button");
const status = document.querySelector("#data-status");
const errorBox = document.querySelector("#error");
const loading = document.querySelector("#loading");
const toast = document.querySelector("#toast");

let current = null;
let currentCapital = 500;
let currentPage = "setup";
let reasonFilter = "all";
let dataTab = "market";
let drilldownContext = null;
let poolsPage = 0;
let holdersPage = 0;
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
      const definition = el("dd");
      if (value instanceof Node) definition.append(value);
      else definition.textContent = value;
      definition.title = value instanceof Node ? value.textContent : String(value);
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

function syncUrl({ push = false } = {}) {
  const params = new URLSearchParams({
    mint: mintInput.value.trim(),
    capital: String(Math.round(currentCapital)),
    lang,
    view: currentPage,
  });
  if (current) params.set("sub", dataTab);
  const url = `${window.location.pathname}?${params}`;
  if (push) window.history.pushState(null, "", url);
  else window.history.replaceState(null, "", url);
}

function setStatus(key) {
  statusKey = key;
  // The pill only surfaces during loading or when attention is needed;
  // "Ready" / "Live data loaded" at idle say nothing.
  status.hidden = key === "ready" || key === "loaded";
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
    "#deck-page-summary": "summaryTab",
    "#deck-page-modal": "modalTab",
    "#deck-page-checklist": "checklistTab",
    "#deck-page-data": "dataTab",
    "#back-label": "backToSetup",
    "#glossary-button-label": "glossaryButton",
    "#why-summary": "whySummary",
    "#advanced-summary": "advancedSummary",
    "#checklist-title": "checklistTitle",
    "#limit-title": "limitTitle",
    "#snapshot-title": "snapshotTitle",
    "#holders-title": "holdersTitle",
    "#holder-note": "holderNote",
    "#copy-mint": "copyMint",
    "#mint-explorer": "openSolscan",
    "#tab-market-button": "marketTab",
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
  document.querySelector("#deck-nav").setAttribute("aria-label", t("resultPanels"));
  renderPopular();
  setStatus(statusKey);
  renderRecent();
  if (current) render();
  syncUrl();
}

function formatAge(seconds) {
  if (seconds < 60) return t("ageNow");
  if (seconds < 3600) return t("ageMinutes", Math.floor(seconds / 60));
  if (seconds < 86400) return t("ageHours", Math.floor(seconds / 3600));
  return t("ageDays", Math.floor(seconds / 86400));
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
      card.title = `${token.name || token.symbol || "Token"} · ${token.mint}`;
      card.setAttribute("aria-label", token.name || token.symbol || "Token");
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

let popularLoading = false;
async function loadPopular() {
  if (popularLoading) return;
  if (popularUpdatedAt && Date.now() - popularUpdatedAt.getTime() < 45_000) return;
  popularLoading = true;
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
  } finally {
    popularLoading = false;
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
  if (
    evaluation.avoidReasons.some((reason) =>
      reason.startsWith("Dangerous Token-2022 extension"),
    )
  ) {
    reasons.push(t("reasonDangerousExtension"));
  } else if (
    evaluation.cautionReasons.some(
      (reason) =>
        reason.startsWith("Token-2022 extension needs verification") ||
        reason.startsWith("Unverified Token-2022 extension"),
    )
  ) {
    reasons.push(t("reasonExtensionCheck"));
  }
  if (String(evidence.honeypot).toLowerCase() === "true") {
    reasons.unshift(t("reasonHoneypot"));
  }
  const recentMove = evaluation.recentMove ?? analyzeRecentMove(evidence);
  if (evaluation.verdict !== "reference" && recentMove.state === "sharp_drop") {
    reasons.push(t("reasonRecentDrop", signedPercent(recentMove.h1), signedPercent(recentMove.h24)));
  } else if (evaluation.verdict !== "reference" && recentMove.state === "sharp_surge") {
    reasons.push(t("reasonRecentSurge", signedPercent(recentMove.h1), signedPercent(recentMove.h24)));
  } else if (evaluation.verdict !== "reference" && recentMove.state === "whipsaw") {
    reasons.push(t("reasonRecentWhipsaw", signedPercent(recentMove.h1), signedPercent(recentMove.h24)));
  }
  if (evaluation.verdict !== "reference" && (evaluation.launchpad ?? evidence.launchpad)?.status === "bonding_curve") {
    reasons.push(t("reasonBondingCurve"));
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

const reasonText = {
  en: {
    "Solana RPC verification was unavailable.": "The direct Solana check was unavailable, so token controls could not be fully verified.",
    "Solana RPC does not confirm this address as a mint account.": "Solana does not confirm this address as a token mint. Do not buy from this address.",
    "CoinGecko and Solana RPC disagree on mint authority; RPC was used.": "CoinGecko and Solana disagree about who can create more tokens; the direct Solana result was used.",
    "CoinGecko and Solana RPC disagree on freeze authority; RPC was used.": "CoinGecko and Solana disagree about who can freeze wallets; the direct Solana result was used.",
    "Core pool or liquidity evidence is missing.": "The main trading market or its funds could not be verified.",
    "Effective liquidity is below $10,000.": "Trading funds are below $10,000, so entering and exiting can move price sharply.",
    "CoinGecko reports a honeypot.": "This token is flagged as hard or impossible to sell.",
    "Mint or freeze authority is still active.": "The creator can still create more tokens or freeze wallets.",
    "Planned capital is more than 3x the tradability cap.": "Your capital is more than 3× the market absorption limit, so it is far too large for this market.",
    "Developer holding is above 10%.": "The labeled creator wallet holds more than 10%, so one sale could pressure price heavily.",
    "Top 10 holders exceed 80% with a young primary pool or thin liquidity.": "The 10 largest wallets hold more than 80% while the market is young or thin.",
    "24-hour volume evidence is unavailable.": "24-hour trading value is unavailable, so market activity could not be verified.",
    "Planned capital is above the tradability cap.": "Your capital is above the market absorption limit.",
    "Incomplete data: mint or freeze authority status is unknown.": "Whether the creator can mint or freeze is unknown.",
    "Incomplete data: primary pool age is unavailable.": "The main market age is unavailable, so the limit was reduced.",
    "Primary pool is younger than 7 days.": "The main trading market is under 7 days old.",
    "Primary pool is younger than 24 hours.": "The main trading market is under 24 hours old.",
    "Incomplete data: holder concentration data is unavailable.": "Holder concentration data is unavailable.",
    "Top 10 raw holder concentration is above 50%.": "The 10 largest visible wallets hold more than 50%.",
    "One unlabeled holder exceeds 15%.": "One unnamed wallet holds more than 15%.",
    "Developer holding is between 5% and 10%.": "The labeled creator wallet holds 5–10%.",
    "One unlabeled holder exceeds 30%; verify whether it is a pool, lock, exchange, or whale wallet.": "One unnamed wallet holds more than 30%. Check whether it is pool funds, a lock, an exchange, or a large private wallet.",
    "Honeypot status is unknown and transfer behavior is unverified.": "A live sell test was not run and transfer behavior is not fully verified.",
    "Token volume/liquidity ratio is above 25.": "Trading value is far larger than trading funds, so price can move sharply.",
    "Primary-pool volume/liquidity ratio is above 15.": "Trading value in the main market is far larger than its funds, so price can move sharply.",
    "Token volume/liquidity ratio is below 0.05.": "Trading activity is very low compared with trading funds, so exiting may be slow.",
    "Recent primary-pool move is a sharp drop; entry and exit prices can shift quickly.": "The main pool has dropped sharply recently, so entry and exit prices can shift quickly. This is volatility context, not a prediction.",
    "Recent primary-pool move is a sharp surge; entry and exit prices can shift quickly.": "The main pool has surged sharply recently, so entry and exit prices can shift quickly. This is volatility context, not a prediction.",
    "Recent primary-pool move is a sharp whipsaw; entry and exit prices can shift quickly.": "The main pool has whipsawed sharply recently, so entry and exit prices can shift quickly. This is volatility context, not a prediction.",
    "Token is still on the launchpad bonding curve or migration is not confirmed complete; pre-migration liquidity can be thin and migration can disrupt trading.": "This token is still on the launchpad bonding curve, or migration is not confirmed complete. Pre-migration liquidity can be thin and migration can disrupt trading.",
    "Launchpad migration is reported complete; that does not mean low risk or stable liquidity.": "Launchpad migration is reported complete; that does not mean low risk or stable liquidity.",
    "Honeypot feed is unavailable; authorities are revoked and no dangerous token-program transfer control was detected, but a live sell simulation was not run.": "No dangerous transfer control was found and creator powers are revoked, but a live sell test was not run, so sellability is not fully proven.",
    "Developer holding is unavailable; unavailable or low developer holding does not rule out bundled or insider wallets.": "Creator-wallet holding is unavailable. Linked or insider wallets are not checked.",
    "Low developer holding does not rule out bundled or insider wallets.": "The labeled creator wallet looks small, but that does not prove holdings are clean; linked or insider wallets may still exist.",
    "Token-level total reserve was missing, so primary-pool reserve was used.": "Total trading funds were missing, so the main market figure was used.",
    "Token-level volume was missing, so primary-pool volume was used.": "Total trading value was missing, so the main market figure was used.",
    "Liquidity is fragmented across returned pools.": "Trading funds are spread across several markets, so the main market is only part of the picture.",
    "Primary-pool reserve exceeds token-level total reserve; the smaller figure anchors the tradability cap.": "Market-fund figures disagree: the main market is reported larger than the token total. The smaller figure was used to stay conservative.",
    "Raw holder concentration can include LP, exchange, treasury, and contract wallets.": "Largest-wallet figures may include pool funds, exchanges, project treasuries, or contract wallets.",
  },
  id: {
    "Solana RPC verification was unavailable.": "Pemeriksaan langsung di Solana tidak tersedia, jadi kontrol token belum bisa diverifikasi penuh.",
    "Solana RPC does not confirm this address as a mint account.": "Solana tidak mengonfirmasi alamat ini sebagai mint token. Jangan membeli dari alamat ini.",
    "CoinGecko and Solana RPC disagree on mint authority; RPC was used.": "CoinGecko dan Solana berbeda soal siapa yang bisa membuat token baru; hasil pemeriksaan langsung di Solana yang dipakai.",
    "CoinGecko and Solana RPC disagree on freeze authority; RPC was used.": "CoinGecko dan Solana berbeda soal siapa yang bisa membekukan dompet; hasil pemeriksaan langsung di Solana yang dipakai.",
    "Core pool or liquidity evidence is missing.": "Pasar jual-beli utama atau dananya belum bisa diverifikasi.",
    "Effective liquidity is below $10,000.": "Dana jual-beli di bawah $10.000, jadi masuk dan keluar bisa menggeser harga tajam.",
    "CoinGecko reports a honeypot.": "Token ini terdeteksi sulit atau tidak bisa dijual.",
    "Mint or freeze authority is still active.": "Pembuatnya masih bisa membuat token baru atau membekukan dompet.",
    "Planned capital is more than 3x the tradability cap.": "Modalmu lebih dari 3× batas daya serap pasar, jadi jauh terlalu besar untuk pasar ini.",
    "Developer holding is above 10%.": "Dompet pembuat terlabel memegang lebih dari 10%, jadi satu penjualan bisa menekan harga keras.",
    "Top 10 holders exceed 80% with a young primary pool or thin liquidity.": "10 dompet terbesar memegang lebih dari 80% saat pasarnya masih muda atau tipis.",
    "24-hour volume evidence is unavailable.": "Nilai transaksi 24 jam tidak tersedia, jadi aktivitas pasar belum bisa diverifikasi.",
    "Planned capital is above the tradability cap.": "Modalmu melewati batas daya serap pasar.",
    "Incomplete data: mint or freeze authority status is unknown.": "Belum diketahui apakah pembuat masih bisa mint atau freeze.",
    "Incomplete data: primary pool age is unavailable.": "Usia pasar utama tidak tersedia, jadi batas pasar dikurangi.",
    "Primary pool is younger than 7 days.": "Pasar jual-beli utamanya berusia kurang dari 7 hari.",
    "Primary pool is younger than 24 hours.": "Pasar jual-beli utamanya berusia kurang dari 24 jam.",
    "Incomplete data: holder concentration data is unavailable.": "Data penguasaan pemegang tidak tersedia.",
    "Top 10 raw holder concentration is above 50%.": "10 dompet terbesar yang terlihat memegang lebih dari 50%.",
    "One unlabeled holder exceeds 15%.": "Satu dompet tanpa nama memegang lebih dari 15%.",
    "Developer holding is between 5% and 10%.": "Dompet pembuat terlabel memegang 5–10%.",
    "One unlabeled holder exceeds 30%; verify whether it is a pool, lock, exchange, or whale wallet.": "Satu dompet tanpa nama memegang lebih dari 30%. Periksa apakah itu dana pool, kunci likuiditas, bursa, atau dompet pribadi besar.",
    "Honeypot status is unknown and transfer behavior is unverified.": "Tes jual langsung belum dijalankan dan perilaku transfer belum terverifikasi penuh.",
    "Token volume/liquidity ratio is above 25.": "Nilai transaksi jauh lebih besar dari dana jual-beli, jadi harga bisa bergerak tajam.",
    "Primary-pool volume/liquidity ratio is above 15.": "Nilai transaksi di pasar utama jauh lebih besar dari dananya, jadi harga bisa bergerak tajam.",
    "Token volume/liquidity ratio is below 0.05.": "Aktivitas transaksi sangat rendah dibanding dana jual-beli, jadi keluar bisa lambat.",
    "Recent primary-pool move is a sharp drop; entry and exit prices can shift quickly.": "Pool utama baru turun tajam, jadi harga masuk dan keluar bisa bergeser cepat. Ini konteks volatilitas, bukan prediksi.",
    "Recent primary-pool move is a sharp surge; entry and exit prices can shift quickly.": "Pool utama baru naik tajam, jadi harga masuk dan keluar bisa bergeser cepat. Ini konteks volatilitas, bukan prediksi.",
    "Recent primary-pool move is a sharp whipsaw; entry and exit prices can shift quickly.": "Pool utama baru berayun tajam dua arah, jadi harga masuk dan keluar bisa bergeser cepat. Ini konteks volatilitas, bukan prediksi.",
    "Token is still on the launchpad bonding curve or migration is not confirmed complete; pre-migration liquidity can be thin and migration can disrupt trading.": "Token ini masih di bonding curve launchpad, atau migrasinya belum terkonfirmasi selesai. Likuiditas sebelum migrasi bisa tipis dan migrasi bisa mengganggu perdagangan.",
    "Launchpad migration is reported complete; that does not mean low risk or stable liquidity.": "Migrasi launchpad dilaporkan selesai; itu tidak berarti risiko rendah atau likuiditas stabil.",
    "Honeypot feed is unavailable; authorities are revoked and no dangerous token-program transfer control was detected, but a live sell simulation was not run.": "Kontrol transfer berbahaya tidak ditemukan dan kuasa pembuat sudah dicabut, tetapi tes jual langsung belum dijalankan, jadi kemampuan menjual belum terbukti penuh.",
    "Developer holding is unavailable; unavailable or low developer holding does not rule out bundled or insider wallets.": "Kepemilikan dompet pembuat tidak tersedia. Dompet terhubung atau orang dalam belum diperiksa.",
    "Low developer holding does not rule out bundled or insider wallets.": "Dompet pembuat terlabel terlihat kecil, tetapi itu tidak membuktikan sebaran bersih; dompet terhubung atau orang dalam masih mungkin ada.",
    "Token-level total reserve was missing, so primary-pool reserve was used.": "Total dana jual-beli tidak tersedia, jadi angka pasar utama yang dipakai.",
    "Token-level volume was missing, so primary-pool volume was used.": "Total nilai transaksi tidak tersedia, jadi angka pasar utama yang dipakai.",
    "Liquidity is fragmented across returned pools.": "Dana jual-beli tersebar di beberapa pasar, jadi pasar utama hanya sebagian gambaran.",
    "Primary-pool reserve exceeds token-level total reserve; the smaller figure anchors the tradability cap.": "Angka dana pasar tidak konsisten: pasar utama tercatat lebih besar dari total token. Angka yang lebih kecil dipakai agar lebih hati-hati.",
    "Raw holder concentration can include LP, exchange, treasury, and contract wallets.": "Angka dompet terbesar bisa mencakup dana pool, bursa, kas proyek, atau dompet kontrak.",
  },
};

function extensionDisplayName(name) {
  const labels = {
    metadataPointer: ["Metadata pointer", "Penunjuk metadata"],
    tokenMetadata: ["Token metadata", "Metadata token"],
    permanentDelegate: ["Permanent delegate", "Delegasi permanen"],
    transferHook: ["Transfer hook", "Hook transfer"],
    pausableConfig: ["Pausable transfers", "Transfer bisa dijeda"],
    defaultAccountState: ["Default account state", "Status akun bawaan"],
    transferFeeConfig: ["Transfer fee", "Biaya transfer"],
    mintCloseAuthority: ["Mint close authority", "Kuasa menutup mint"],
    nonTransferable: ["Non-transferable", "Tidak bisa ditransfer"],
    confidentialTransferMint: ["Confidential transfers", "Transfer rahasia"],
    interestBearingConfig: ["Interest-bearing", "Berbunga"],
    memoTransfer: ["Memo transfer", "Transfer memo"],
  };
  const label = labels[name]?.[lang === "id" ? 1 : 0];
  return label || name;
}

function extensionChips(extensions) {
  if (!extensions?.length) return t("noneDetected");
  const wrap = el("span", "extension-chips");
  extensions.forEach((name) => wrap.append(el("span", "extension-chip", extensionDisplayName(name))));
  return wrap;
}

function displayReason(text) {
  const dangerous = text.match(/^Dangerous Token-2022 extension detected: (.+)\.$/);
  if (dangerous) {
    return lang === "id"
      ? `Aturan khusus berbahaya terdeteksi: ${extensionDisplayName(dangerous[1])}. Aturan ini bisa membatasi atau mengontrol transfer.`
      : `Dangerous special rule detected: ${extensionDisplayName(dangerous[1])}. It can restrict or control transfers.`;
  }
  const caution = text.match(/^Token-2022 extension needs verification: (.+)\.$/);
  if (caution) {
    return lang === "id"
      ? `Aturan khusus perlu diperiksa: ${extensionDisplayName(caution[1])}.`
      : `Special rule needs checking: ${extensionDisplayName(caution[1])}.`;
  }
  const unknown = text.match(/^Unverified Token-2022 extension detected: (.+)\.$/);
  if (unknown) {
    return lang === "id"
      ? `Aturan khusus yang belum terverifikasi terdeteksi: ${extensionDisplayName(unknown[1])}.`
      : `Unverified special rule detected: ${extensionDisplayName(unknown[1])}.`;
  }
  const reference = text.match(/^(.+) is a reference asset, not a long-tail token\. Issuer authority is shown for context\.$/);
  if (reference) {
    return lang === "id"
      ? `${reference[1]} adalah token besar/referensi, bukan token long-tail. Kontrol penerbit ditampilkan sebagai konteks.`
      : `${reference[1]} is a major/reference token, not a long-tail token. Issuer controls are shown for context.`;
  }
  return reasonText[lang][text] || text;
}

function groupedReasonItems(evaluation) {
  const caution = [...evaluation.cautionReasons];
  const tokenTurnover = "Token volume/liquidity ratio is above 25.";
  const poolTurnover = "Primary-pool volume/liquidity ratio is above 15.";
  let cautionItems;
  if (caution.includes(tokenTurnover) && caution.includes(poolTurnover)) {
    cautionItems = caution
      .filter((text) => text !== tokenTurnover && text !== poolTurnover)
      .map(displayReason);
    cautionItems.push(t("turnoverReason", ratio(evaluation.vlToken), ratio(evaluation.vlPool)));
  } else {
    cautionItems = caution.map(displayReason);
  }
  return [
    ["avoid", t("avoidLabel"), evaluation.avoidReasons.map(displayReason)],
    ["caution", t("cautionLabel"), cautionItems],
    ["note", t("dataNoteLabel"), evaluation.notes.map(displayReason)],
  ];
}

function renderGroupedReasons(evaluation) {
  const groups = groupedReasonItems(evaluation);
  document.querySelector("#why-summary").textContent = t(
    "whySummaryCounts",
    groups[0][2].length,
    groups[1][2].length,
    groups[2][2].length,
  );
  document.querySelector("#deck-page-reasons").textContent = t(
    "reasonsTab",
    groups.reduce((total, [, , items]) => total + items.length, 0),
  );
  renderReasonFilter(groups);
  document.querySelector("#grouped-reasons").replaceChildren(
    ...groups
      .filter(([, , items]) => items.length)
      .map(([kind, label, items]) => {
        const section = el("section", `reason-group ${kind}`);
        section.dataset.kind = kind;
        section.hidden = reasonFilter !== "all" && reasonFilter !== kind;
        const heading = el("h3", "", `${label} (${items.length})`);
        const list = el("ul");
        items.forEach((item) => list.append(el("li", "", item)));
        section.append(heading, list);
        return section;
      }),
  );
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
  document.querySelector("#capital-panel-title").textContent =
    t("analysisTitle", money(currentCapital));
  document.querySelector("#capital-panel-badge").textContent = t("simulationBadge");
  document.querySelector("#blind-spots-strip").textContent = t("blindSpots");
  const hardAvoid = evaluation.avoidReasons.some(
    (reason) => !reason.includes("more than 3x"),
  );
  const beginnerCapital = hardAvoid
    ? t("beginnerCapitalHardAvoid", money(currentCapital))
    : evaluation.verdict === "reference"
      ? t("beginnerCapitalReference", money(currentCapital))
      : evaluation.suggestedMaxUsd === null
        ? t("beginnerCapitalUnknown", money(currentCapital))
        : currentCapital > evaluation.suggestedMaxUsd
          ? t(
              "beginnerCapitalOver",
              money(evaluation.suggestedMaxUsd),
              money(currentCapital),
            )
          : t(
              "beginnerCapitalWithin",
              money(evaluation.suggestedMaxUsd),
              money(currentCapital),
            );
  const priceRiseScenario = entry?.scenarios.find(
    (scenario) => scenario.priceRisePct === 50,
  );
  const beginnerPrice =
    entry && priceRiseScenario
      ? t(
          "beginnerPrice",
          tokenAmount(entry.snapshotTokens),
          symbol,
          tokenAmount(priceRiseScenario.tokens),
        )
      : t("beginnerPriceUnknown");
  const beginnerControl =
    evidence.developerHoldingPercentage !== null &&
    evidence.developerHoldingPercentage >= 5
      ? t(
          "beginnerControlDev",
          percent(evidence.holderDistribution.top10),
          percent(evidence.developerHoldingPercentage),
        )
      : t(
          "beginnerControl",
          percent(evidence.holderDistribution.top10),
        );
  // Tile 3 reports extreme recent movement as volatility context, plus pool
  // turnover with a skepticism cue. Neither is framed as a buy signal.
  const turnover = tape.turnoverH24;
  const repeatedVolume =
    turnover !== null &&
    tape.flags.some((flag) =>
      ["repeat-wallets", "micro-transactions", "count-divergence"].includes(flag),
    );
  const turnoverText =
    turnover === null
      ? t("beginnerTurnoverUnknown")
      : turnover > 10
        ? t("beginnerTurnoverHigh", decimal(turnover, 1))
        : repeatedVolume
          ? t("beginnerTurnoverRepeated", decimal(turnover, 1))
          : t("beginnerTurnover", decimal(turnover, 1));
  const recentMove = evaluation.recentMove ?? analyzeRecentMove(evidence);
  const recentMoveText =
    recentMove.state === "unavailable"
      ? t("beginnerRecentMoveUnavailable")
      : recentMove.caution
        ? t(
            "beginnerRecentMoveCaution",
            t("recentMoveStates")[recentMove.state],
            signedPercent(recentMove.h1),
            signedPercent(recentMove.h6),
            signedPercent(recentMove.h24),
          )
        : t(
            "beginnerRecentMoveCalm",
            signedPercent(recentMove.h1),
            signedPercent(recentMove.h6),
            signedPercent(recentMove.h24),
          );
  const beginnerActivityText = `${recentMoveText} ${turnoverText}`;
  document.querySelector("#beginner-summary").replaceChildren(
    ...[
      beginnerCapital,
      beginnerPrice,
      beginnerActivityText,
      beginnerControl,
    ].map((text) => el("li", "", text)),
  );
  document.querySelector("#glossary-summary").textContent =
    t("glossarySummary");
  document.querySelector("#glossary-list").replaceChildren(
    ...t("glossary").map(([term, meaning]) => {
      const row = el("div");
      row.append(el("dt", "", term), el("dd", "", meaning));
      return row;
    }),
  );
  const detailKey = `${evidence.mint}:${evidence.fetchedAt}`;
  const marketTab = document.querySelector("#tab-market");
  if (marketTab.dataset.evidenceKey !== detailKey) {
    marketTab.dataset.evidenceKey = detailKey;
    ["#entry-section", "#tape-section", "#downside-section"].forEach((id) => {
      document.querySelector(id).open = false;
    });
  }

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

  document.querySelector("#downside-section-title").textContent =
    t("downsideSectionTitle");
  document.querySelector("#downside-summary").textContent = t(
    "downsideSummary",
    money(currentCapital),
  );
  document.querySelector("#max-loss-line").textContent =
    t("maxLossLine", money(currentCapital));
  const warning = document.querySelector("#small-capital-warning");
  warning.hidden = !estimate.smallCapital;
  warning.textContent = t(
    "smallCapitalWarning",
    money(currentCapital),
    money(estimate.downside.find((item) => item.dropPct === 90)?.remainingUsd),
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
            : `${t("downsideLeft", money(item.lossUsd), money(item.remainingUsd))} · ${
                item.recoveryPct === null
                  ? t("downsideNoRecovery")
                  : t("recoveryNeeded", decimal(item.recoveryPct, 0))
              }`,
        ),
      );
      return card;
    }),
  );
  document.querySelector("#downside-note").textContent = t("downsideNote");

}

function renderChecklist(evidence, evaluation) {
  const authority = authorityState(evidence);
  const isReference = evaluation.verdict === "reference";
  const honeypot = String(evidence.honeypot ?? "unknown").toLowerCase();
  const top10 = evidence.holderDistribution.top10;
  const dev = evidence.developerHoldingPercentage;
  const recentMove = evaluation.recentMove ?? analyzeRecentMove(evidence);
  const launchpad = evaluation.launchpad ?? evidence.launchpad ?? { status: "not_reported" };
  const launchpadDetail =
    launchpad.status === "not_reported"
      ? t("launchpadStates").not_reported
      : `${t("launchpadStates")[launchpad.status]}${
          launchpad.graduationPercentage === null ||
          launchpad.graduationPercentage === undefined
            ? ""
            : ` · ${percent(launchpad.graduationPercentage)}`
        }`;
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
      `${money(evidence.effectiveLiquidityUsd, true)} · ${t("minimumFunds")}`,
    ],
    [
      isReference ? "unknown" : authority === "none" ? "pass" : authority === "active" ? "fail" : "unknown",
      t("authority"),
      isReference ? t("issuerControlled") : authority === "none" ? t("revoked") : authority === "active" ? t("active") : t("unavailable"),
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
        ? evidence.solanaRpc.extensions.map(extensionDisplayName).join(", ")
        : evidence.solanaRpc?.ownerProgram
          ? t("noSpecialRules")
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
    [
      recentMove.state === "unavailable" ? "unknown" : recentMove.caution ? "warn" : "pass",
      t("recentMove"),
      recentMove.state === "unavailable"
        ? t("recentMoveStates").unavailable
        : `${t("recentMoveStates")[recentMove.state]} · ${t("windowLabels").h1} ${signedPercent(recentMove.h1)} · ${t("windowLabels").h24} ${signedPercent(recentMove.h24)}`,
    ],
    [
      launchpad.status === "bonding_curve" ? "warn" : "neutral",
      t("launchpadStatus"),
      launchpadDetail,
    ],
  ];
  const icons = { pass: "✓", warn: "!", fail: "×", unknown: "?", neutral: "i" };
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

function pagedTable(headers, rows, page, setPage) {
  const pageSize = 6;
  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
  const safePage = Math.max(0, Math.min(page, totalPages - 1));
  const wrap = el("div", "paged-table");
  wrap.append(table(headers, rows.slice(safePage * pageSize, safePage * pageSize + pageSize)));
  if (totalPages > 1) {
    const pager = el("div", "table-pager");
    const prev = el("button", "text-button", "‹");
    prev.type = "button";
    prev.disabled = safePage === 0;
    prev.addEventListener("click", () => setPage(safePage - 1));
    const next = el("button", "text-button", "›");
    next.type = "button";
    next.disabled = safePage === totalPages - 1;
    next.addEventListener("click", () => setPage(safePage + 1));
    pager.append(prev, el("span", "pager-label", `${safePage + 1} / ${totalPages}`), next);
    wrap.append(pager);
  }
  return wrap;
}
function renderDrilldown(evidence, solana, evaluation) {
  drilldownContext = { evidence, solana, evaluation };
  document.querySelector("#tab-pools").replaceChildren(
    evidence.pools?.length
      ? pagedTable(
          [t("primaryPool"), "DEX", t("reserve"), t("volume24h"), t("ageLabel"), t("link")],
          evidence.pools.map((pool) => [
            pool.name || t("unnamedPool"),
            pool.dex || t("unavailable"),
            money(pool.reserveUsd, true),
            money(pool.volumeH24Usd, true),
            age(pool.ageHours),
            explorerLink(pool.address),
          ]),
          poolsPage,
          (page) => { poolsPage = page; renderDrilldown(evidence, solana, evaluation); },
        )
      : el("p", "muted", t("unavailable")),
  );
  document.querySelector("#holder-table").replaceChildren(
    evidence.topHolders?.length
      ? pagedTable(
          [t("rank"), t("holder"), t("label"), t("share"), t("value"), t("link")],
          evidence.topHolders.map((holder) => [
            String(holder.rank),
            shortAddress(holder.address),
            el("span", `badge ${holder.label ? "" : "unlabeled"}`, holder.label || t("unlabeled")),
            percent(holder.percentage),
            money(holder.valueUsd, true),
            explorerLink(holder.address),
          ]),
          holdersPage,
          (page) => { holdersPage = page; renderDrilldown(evidence, solana, evaluation); },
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
    [
      t("launchpadEvidence"),
      (() => {
        const launchpad = evaluation.launchpad ?? evidence.launchpad ?? { status: "not_reported" };
        return launchpad.status === "not_reported"
          ? t("launchpadStates").not_reported
          : `${t("launchpadStates")[launchpad.status]}${
              launchpad.graduationPercentage === null ||
              launchpad.graduationPercentage === undefined
                ? ""
                : ` · ${percent(launchpad.graduationPercentage)}`
            }`;
      })(),
    ],
  ]);
  setDefinitionList("#holder-evidence", [
    [t("holderCount"), evidence.holderCount?.toLocaleString(lang === "id" ? "id-ID" : "en-US") || t("unavailable")],
    [t("top10Raw"), percent(evidence.holderDistribution.top10)],
    [t("largestUnlabeled"), percent(evidence.unlabeledMaxHolder)],
    [t("devHolding"), percent(evidence.developerHoldingPercentage)],
    [t("mintAuthorityCg"), evidence.mintAuthority ? localizedBoolean(evidence.mintAuthority) : t("unavailable")],
    [t("freezeAuthorityCg"), evidence.freezeAuthority ? localizedBoolean(evidence.freezeAuthority) : t("unavailable")],
    [t("honeypotMetric"), localizedBoolean(evidence.honeypot)],
    [t("gtScore"), evidence.gtScore === null ? t("unavailable") : decimal(evidence.gtScore, 1)],
    [t("holderUpdated"), evidence.holderDistribution.lastUpdated ? new Date(evidence.holderDistribution.lastUpdated).toLocaleDateString(lang === "id" ? "id-ID" : "en-US", { day: "numeric", month: "short", year: "numeric" }) : t("unavailable")],
  ]);
  setDefinitionList("#solana-evidence", [
    [t("mintExists"), solana.exists === null ? t("unavailable") : solana.exists ? t("yes") : t("no")],
    [
      t("ownerProgram"),
      solana.ownerProgram === "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"
        ? t("classicToken")
        : solana.ownerProgram === "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb"
          ? t("token2022")
          : shortAddress(solana.ownerProgram),
    ],
    [t("mintAuthority"), solana.error || solana.exists !== true ? t("rpcUnavailable") : solana.mintAuthority ? shortAddress(solana.mintAuthority) : t("revoked")],
    [t("freezeAuthority"), solana.error || solana.exists !== true ? t("rpcUnavailable") : solana.freezeAuthority ? shortAddress(solana.freezeAuthority) : t("revoked")],
    [
      t("rawSupply"),
      // RPC reports supply in the smallest unit; divide by 10^decimals to
      // show real tokens. Without decimals the raw number is meaningless,
      // so show unavailable instead of a misleading figure.
      solana.supply && typeof solana.decimals === "number"
        ? new Intl.NumberFormat(lang === "id" ? "id-ID" : "en-US", {
            notation: "compact",
            maximumFractionDigits: 2,
          }).format(Number(solana.supply) / 10 ** solana.decimals)
        : t("unavailable"),
    ],
    [t("extensions"), extensionChips(solana.extensions)],
    [t("rpcSlot"), solana.slot?.toLocaleString(lang === "id" ? "id-ID" : "en-US") || t("unavailable")],
  ]);
  document.querySelector("#source-line").textContent = t("sourceLine");
}

function updateFreshness() {
  if (!current) return;
  const seconds = Math.max(0, Math.round((Date.now() - new Date(current.evidence.fetchedAt).getTime()) / 1000));
  const node = document.querySelector("#freshness");
  node.textContent = seconds < 300
    ? `${t("liveSnapshot")} · ${formatAge(seconds)}`
    : `${t("staleSnapshot")} · ${formatAge(seconds)}`;
  node.classList.toggle("stale", seconds >= 300);
}

function render() {
  if (!current) return;
  const evidence = current.evidence;
  const evaluation = evaluateRisk(evidence, currentCapital);
  loading.hidden = true;

  document.querySelector("#token-avatar").textContent =
    (evidence.symbol || evidence.name || "?").slice(0, 2).toUpperCase();
  document.querySelector("#token-title").textContent =
    `${evidence.symbol || "Token"}${evidence.name && evidence.name !== evidence.symbol ? ` · ${evidence.name}` : ""}`;
  document.querySelector("#token-subtitle").textContent = shortAddress(evidence.mint);
  document.querySelector("#token-subtitle").title = evidence.mint;
  document.querySelector("#mint-explorer").href = `https://solscan.io/token/${evidence.mint}`;
  updateFreshness();
  updateDeckChip();

  const card = document.querySelector("#page-summary");
  const isStale = mintInput.value.trim() !== evidence.mint;
  card.className = `page panel answer-card ${evaluation.verdict}${isStale ? " stale" : ""}`;
  const staleBanner = document.querySelector("#stale-banner");
  staleBanner.hidden = !isStale;
  staleBanner.textContent = t("staleAnswer");
  document.querySelector("#verdict-title").textContent = t(evaluation.verdict);
  document.querySelector("#verdict-icon").textContent = {
    consider: "✓",
    caution: "!",
    avoid: "×",
    reference: "i",
  }[evaluation.verdict];
  document.querySelector("#planned-capital").textContent = money(currentCapital);
  const hardAvoidForLimit = evaluation.avoidReasons.some(
    (reason) => !reason.includes("more than 3x"),
  );
  document.querySelector("#suggested-max").textContent =
    evaluation.verdict === "reference"
      ? t("noCapNeeded")
      : hardAvoidForLimit
        ? t("noSafeLimit")
        : money(evaluation.suggestedMaxUsd);
  document.querySelector("#limit-visual").hidden =
    evaluation.verdict === "reference" || hardAvoidForLimit;

  const overBy = evaluation.suggestedMaxUsd === null ? null : currentCapital - evaluation.suggestedMaxUsd;
  document.querySelector("#status-sentence").textContent = hardAvoidForLimit
    ? t("statusHardAvoid")
    : evaluation.verdict === "reference"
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
  renderGroupedReasons(evaluation);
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

async function analyze({ showSummary = false } = {}) {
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
    if (showSummary) showPage(typeof showSummary === "string" ? showSummary : "summary");
  } catch (error) {
    if (error?.name === "AbortError") return;
    setStatus("needsAttention");
    const message = error instanceof Error ? error.message : t("analysisFailed");
    errorBox.textContent = message;
    errorBox.hidden = false;
    loading.hidden = true;
    if (current) showToast(message);
    else showPage("setup");
  } finally {
    if (analyzeController === controller) {
      button.disabled = false;
      document.querySelectorAll("[data-popular-mint]").forEach((item) => { item.disabled = false; });
    }
  }
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  analyze({ showSummary: true });
});
capitalInput.addEventListener("input", () => syncCapital(capitalInput.value, "input"));
mintInput.addEventListener("input", () => {
  render();
  renderPopular();
});
document.querySelector("#popular-refresh").addEventListener("click", loadPopular);

const PAGES = ["setup", "summary", "modal", "reasons", "checklist", "data"];
const REPORT_PAGES = ["summary", "modal", "reasons", "checklist", "data"];
function updateDeckChip() {
  const chip = document.querySelector("#deck-chip");
  if (!current) { chip.textContent = ""; return; }
  const evaluation = evaluateRisk(current.evidence, currentCapital);
  chip.textContent = `${current.evidence.symbol || "Token"} · ${t(evaluation.verdict)}`;
}
function showPage(name, { push = false } = {}) {
  if (!PAGES.includes(name)) name = "setup";
  if (name !== "setup" && !current) name = "setup";
  currentPage = name;
  document.body.dataset.mode = name === "setup" ? "cek" : "deck";
  document.body.dataset.page = name;
  PAGES.forEach((page) => {
    const section = document.querySelector(`#page-${page}`);
    section.hidden = page !== name;
    section.scrollTop = 0;
  });
  document.querySelector("#deck-nav").hidden = !current;
  document.querySelectorAll("[data-page]").forEach((tab) => {
    const selected = tab.dataset.page === name;
    tab.setAttribute("aria-selected", String(selected));
    tab.tabIndex = selected ? 0 : -1;
  });
  document.querySelector("#deck-prev").disabled = name === "setup" || name === "summary";
  document.querySelector("#deck-next").disabled = name === "setup" || name === "data";
  updateDeckChip();
  syncUrl({ push });
  window.scrollTo(0, 0);
}
function stepPage(direction) {
  if (currentPage === "setup") { if (direction > 0 && current) showPage("summary", { push: true }); return; }
  const index = REPORT_PAGES.indexOf(currentPage);
  const next = index + direction;
  if (next < 0) showPage("setup", { push: true });
  else if (next < REPORT_PAGES.length) showPage(REPORT_PAGES[next], { push: true });
}
function renderReasonFilter(groups) {
  const container = document.querySelector("#reason-filters");
  const total = groups.reduce((sum, [, , items]) => sum + items.length, 0);
  const pills = [{ kind: "all", label: t("filterAll"), count: total }];
  groups.forEach(([kind, label, items]) => {
    if (items.length) pills.push({ kind, label, count: items.length });
  });
  container.replaceChildren(
    ...pills.map(({ kind, label, count }) => {
      const pill = el("button", "filter-pill", `${label} (${count})`);
      pill.type = "button";
      pill.setAttribute("aria-pressed", String(reasonFilter === kind));
      pill.addEventListener("click", () => {
        reasonFilter = kind;
        renderReasonFilter(groups);
        document.querySelectorAll("#grouped-reasons .reason-group").forEach((section) => {
          section.hidden = reasonFilter !== "all" && section.dataset.kind !== reasonFilter;
        });
        const visibleGroups = [...document.querySelectorAll("#grouped-reasons .reason-group")].filter(
          (section) => !section.hidden,
        ).length;
        document.querySelector("#grouped-reasons").classList.toggle("single-group", visibleGroups === 1);
      });
      return pill;
    }),
  );
}
document.querySelectorAll("[data-page]").forEach((tab, index, tabs) => {
  tab.addEventListener("click", () => showPage(tab.dataset.page, { push: true }));
  tab.addEventListener("keydown", (event) => {
    if (event.key !== "Home" && event.key !== "End") return;
    event.preventDefault();
    const next = event.key === "Home" ? 0 : tabs.length - 1;
    showPage(tabs[next].dataset.page, { push: true });
    tabs[next].focus();
  });
});
const glossaryDialog = document.querySelector("#glossary-dialog");
window.addEventListener("keydown", (event) => {
  if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
  if (glossaryDialog.open) return;
  const target = event.target instanceof Element ? event.target : null;
  if (target?.closest("input, textarea, select")) return;
  if (!current || currentPage === "setup") return;
  event.preventDefault();
  stepPage(event.key === "ArrowRight" ? 1 : -1);
}, true);
// Scrolling must work wherever the pointer is: wheel events over the dark
// margins or the top bars land outside the page, so forward them to it.
document.addEventListener("wheel", (event) => {
  if (glossaryDialog.open) return;
  const page = document.querySelector(".page:not([hidden])");
  if (!page || page.contains(event.target)) return;
  const max = page.scrollHeight - page.clientHeight;
  if (max <= 0) return;
  const next = Math.min(max, Math.max(0, page.scrollTop + event.deltaY));
  if (next === page.scrollTop) return;
  event.preventDefault();
  page.scrollTop = next;
}, { passive: false });
document.querySelector("#deck-prev").addEventListener("click", () => stepPage(-1));
document.querySelector("#deck-next").addEventListener("click", () => stepPage(1));
document.querySelector("#back-to-setup").addEventListener("click", () => showPage("setup", { push: true }));
document.querySelector("#glossary-open").addEventListener("click", () => {
  if (typeof glossaryDialog.showModal === "function") glossaryDialog.showModal();
  else glossaryDialog.setAttribute("open", "");
});
document.querySelector("#glossary-close").addEventListener("click", () => glossaryDialog.close());
glossaryDialog.addEventListener("click", (event) => {
  if (event.target === glossaryDialog) glossaryDialog.close();
});
document.querySelector("#more-reasons").addEventListener("click", () => {
  showPage("reasons", { push: true });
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
document.querySelector("#refresh-button").addEventListener("click", () => analyze({ showSummary: true }));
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
    dataTab = tab.dataset.tab;
    document.querySelectorAll("[data-tab]").forEach((item) => {
      item.setAttribute("aria-selected", String(item === tab));
    });
    ["market", "pools", "holders", "audit"].forEach((name) => {
      document.querySelector(`#tab-${name}`).hidden = name !== tab.dataset.tab;
    });
    syncUrl();
  });
});

applyLanguage();
syncCapital(currentCapital, "init");
loadPopular();
const initialView = initialParams.get("view");
const initialPage = ["summary", "modal", "reasons", "checklist", "data"].includes(initialView) ? initialView : "summary";
if (["market", "pools", "holders", "audit"].includes(initialParams.get("sub"))) {
  dataTab = initialParams.get("sub");
  document.querySelectorAll("[data-tab]").forEach((item) => {
    item.setAttribute("aria-selected", String(item.dataset.tab === dataTab));
  });
  ["market", "pools", "holders", "audit"].forEach((name) => {
    document.querySelector(`#tab-${name}`).hidden = name !== dataTab;
  });
}
analyze({ showSummary: initialParams.get("mint") ? initialPage : false });
if (!initialParams.get("mint")) showPage("setup");
window.addEventListener("popstate", () => {
  const params = new URLSearchParams(window.location.search);
  if (["market", "pools", "holders", "audit"].includes(params.get("sub"))) {
    dataTab = params.get("sub");
    document.querySelectorAll("[data-tab]").forEach((item) => {
      item.setAttribute("aria-selected", String(item.dataset.tab === dataTab));
    });
    ["market", "pools", "holders", "audit"].forEach((name) => {
      document.querySelector(`#tab-${name}`).hidden = name !== dataTab;
    });
  }
  showPage(params.get("view") || "setup");
});
setInterval(updateFreshness, 15_000);
setInterval(() => {
  if (!document.hidden) loadPopular();
}, 60_000);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) return;
  loadPopular();
  updateFreshness();
  updatePopularTime();
  if (current && mintInput.value.trim() === current.evidence.mint) {
    const ageSeconds = Math.max(0, Math.round((Date.now() - new Date(current.evidence.fetchedAt).getTime()) / 1000));
    if (ageSeconds > 300) analyze({ scroll: false });
  }
});
setInterval(updatePopularTime, 15_000);
