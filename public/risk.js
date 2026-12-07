export const REFERENCE_MINTS = new Map([
  ["EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v", "USDC stablecoin"],
  ["Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB", "USDT stablecoin"],
  ["So11111111111111111111111111111111111111112", "Wrapped SOL"],
]);

export const CLASSIC_TOKEN_PROGRAM = "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA";
export const TOKEN_2022_PROGRAM = "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb";

const DANGEROUS_EXTENSIONS = new Set([
  "permanentdelegate",
  "nontransferable",
  "transferhook",
  "pausable",
  "pausableconfig",
  "defaultaccountstate",
]);
const CAUTION_EXTENSIONS = new Set([
  "transferfeeconfig",
  "mintcloseauthority",
  "confidentialtransfermint",
  "confidentialtransferfeeconfig",
  "interestbearingconfig",
  "memotransfer",
]);
const BENIGN_EXTENSIONS = new Set([
  "metadatapointer",
  "tokenmetadata",
  "immutableowner",
  "tokengroup",
  "tokengroupmember",
  "grouppointer",
  "groupmemberpointer",
  "cpiguard",
]);

function extensionKey(value) {
  return String(value ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");
}

export function toNumber(value) {
  if (value === null || value === undefined || value === "") return null;
  const result = Number(value);
  return Number.isFinite(result) ? result : null;
}

function ageHours(createdAt, now) {
  if (!createdAt) return null;
  const created = new Date(createdAt);
  if (Number.isNaN(created.getTime())) return null;
  return (now.getTime() - created.getTime()) / 3_600_000;
}

function normalizeLaunchpad(token, info) {
  const candidates = [token?.launchpad_details, info?.launchpad_details];
  const details = candidates.find((candidate) => {
    if (!candidate || typeof candidate !== "object") return false;
    return (
      typeof candidate.completed === "boolean" ||
      candidate.completed === "true" ||
      candidate.completed === "false" ||
      toNumber(candidate.graduation_percentage) !== null ||
      Boolean(candidate.completed_at) ||
      Boolean(candidate.migrated_destination_pool_address)
    );
  });
  if (!details) {
    return {
      status: "not_reported",
      graduationPercentage: null,
      completed: null,
      completedAt: null,
      migratedDestinationPoolAddress: null,
    };
  }

  const completed =
    typeof details.completed === "boolean"
      ? details.completed
      : details.completed === "true"
        ? true
        : details.completed === "false"
          ? false
          : null;
  const rawPercentage = toNumber(details.graduation_percentage);
  const graduationPercentage =
    rawPercentage !== null && rawPercentage >= 0
      ? Math.min(100, rawPercentage)
      : null;
  const completedAt =
    typeof details.completed_at === "string" && details.completed_at
      ? details.completed_at
      : null;
  const migratedDestinationPoolAddress =
    typeof details.migrated_destination_pool_address === "string" &&
    details.migrated_destination_pool_address
      ? details.migrated_destination_pool_address
      : null;

  let status = "not_reported";
  if (completed === true) {
    status = "graduated";
  } else if (completed === false) {
    // A filled curve whose migration is not confirmed complete is still a
    // pre-migration risk, even when the reported percentage reaches 100.
    status = "bonding_curve";
  } else if (
    graduationPercentage !== null &&
    graduationPercentage >= 100 &&
    (completedAt || migratedDestinationPoolAddress)
  ) {
    status = "graduated";
  } else if (graduationPercentage !== null) {
    status = "bonding_curve";
  } else if (completedAt || migratedDestinationPoolAddress) {
    status = "graduated";
  }

  return {
    status,
    graduationPercentage,
    completed,
    completedAt,
    migratedDestinationPoolAddress,
  };
}

export function analyzeRecentMove(evidence) {
  const changes = evidence?.primaryPool?.priceChanges ?? {};
  const h1 = toNumber(changes.h1);
  const h6 = toNumber(changes.h6);
  const h24 = toNumber(changes.h24);
  if (h1 === null && h24 === null) {
    return { state: "unavailable", h1, h6, h24, caution: false };
  }

  // Deliberately wide thresholds: this flags extreme recent volatility as an
  // execution risk. It is not a trend or entry-timing signal.
  const sharpDrop = (h1 !== null && h1 <= -15) || (h24 !== null && h24 <= -30);
  const sharpSurge = (h1 !== null && h1 >= 30) || (h24 !== null && h24 >= 100);
  const state =
    sharpDrop && sharpSurge
      ? "whipsaw"
      : sharpDrop
        ? "sharp_drop"
        : sharpSurge
          ? "sharp_surge"
          : "within_range";
  return { state, h1, h6, h24, caution: state !== "within_range" };
}

export function normalizeEvidence(raw, mint, now = new Date(), solana = null) {
  const token = raw?.token_data?.data?.data?.attributes ?? {};
  const info = raw?.token_info?.data?.data?.attributes ?? {};
  const pools = Array.isArray(raw?.token_pools?.data?.data)
    ? raw.token_pools.data.data
    : [];
  const holders =
    raw?.top_holders?.data?.data?.attributes?.holders ?? [];

  const windows = ["m5", "m15", "m30", "h1", "h6", "h24"];
  const relationshipMint = (value) => {
    const id = value?.data?.id;
    return typeof id === "string" && id.includes("_")
      ? id.slice(id.indexOf("_") + 1)
      : null;
  };
  const orientChange = (value, tokenSide) =>
    // CoinGecko pool price_change_percentage describes the base token.
    // Do not invert it for a quote-side token; that would fabricate its USD move.
    tokenSide === "base" ? toNumber(value) : null;
  const poolRows = pools
    .map((pool) => {
      const attrs = pool?.attributes ?? {};
      const baseMint = relationshipMint(pool?.relationships?.base_token);
      const quoteMint = relationshipMint(pool?.relationships?.quote_token);
      const tokenSide = baseMint === mint ? "base" : quoteMint === mint ? "quote" : null;
      const priceChanges = Object.fromEntries(
        windows.map((window) => [
          window,
          orientChange(attrs.price_change_percentage?.[window], tokenSide),
        ]),
      );
      const volumes = Object.fromEntries(
        windows.map((window) => [window, toNumber(attrs.volume_usd?.[window])]),
      );
      const transactions = Object.fromEntries(
        windows.map((window) => {
          const row = attrs.transactions?.[window] ?? {};
          const buys = toNumber(row.buys);
          const sells = toNumber(row.sells);
          const buyers = toNumber(row.buyers);
          const sellers = toNumber(row.sellers);
          return [
            window,
            tokenSide === "quote"
              ? {
                  buys: sells,
                  sells: buys,
                  buyers: sellers,
                  sellers: buyers,
                  uniqueTraders: toNumber(row.unique_traders),
                }
              : {
                  buys,
                  sells,
                  buyers,
                  sellers,
                  uniqueTraders: toNumber(row.unique_traders),
                },
          ];
        }),
      );
      return {
        name: attrs.name ?? null,
        address: attrs.address ?? null,
        dex: pool?.relationships?.dex?.data?.id ?? null,
        baseMint,
        quoteMint,
        tokenSide,
        reserveUsd: toNumber(attrs.reserve_in_usd),
        volumeH24Usd: volumes.h24,
        volumes,
        priceChanges,
        transactions,
        priceUsd: toNumber(
          tokenSide === "quote"
            ? attrs.quote_token_price_usd
            : attrs.base_token_price_usd,
        ),
        createdAt: attrs.pool_created_at ?? null,
        ageHours: ageHours(attrs.pool_created_at, now),
        priceChangeH24: priceChanges.h24,
      };
    })
    .filter((pool) => pool.reserveUsd !== null);

  const primaryPool =
    poolRows.reduce(
      (best, pool) => (!best || pool.reserveUsd > best.reserveUsd ? pool : best),
      null,
    ) ?? null;
  const oldestReturnedPoolAgeHours = poolRows.reduce(
    (oldest, pool) =>
      pool.ageHours === null ? oldest : Math.max(oldest ?? 0, pool.ageHours),
    null,
  );

  const totalReserveUsd = toNumber(token.total_reserve_in_usd);
  const tokenVolumeH24Usd = toNumber(token.volume_usd?.h24);
  const effectiveLiquidityUsd =
    totalReserveUsd !== null && primaryPool
      ? Math.min(totalReserveUsd, primaryPool.reserveUsd)
      : primaryPool?.reserveUsd ?? null;
  const volumeH24Usd = tokenVolumeH24Usd ?? primaryPool?.volumeH24Usd ?? null;

  const distribution =
    info.holders?.distribution_percentage ?? {};
  const top10 = toNumber(distribution.top_10);
  const unlabeledMaxHolder = holders.reduce((max, holder) => {
    if (holder?.label) return max;
    const percentage = toNumber(holder?.percentage);
    return percentage === null ? max : Math.max(max ?? 0, percentage);
  }, null);

  return {
    mint,
    name: token.name ?? info.name ?? null,
    symbol: token.symbol ?? info.symbol ?? null,
    priceUsd: toNumber(token.price_usd),
    marketCapUsd: toNumber(token.market_cap_usd),
    fdvUsd: toNumber(token.fdv_usd),
    totalReserveUsd,
    tokenVolumeH24Usd,
    volumeH24Usd,
    volumeFallback: tokenVolumeH24Usd === null && volumeH24Usd !== null,
    reserveFallback: totalReserveUsd === null && effectiveLiquidityUsd !== null,
    effectiveLiquidityUsd,
    primaryPool,
    pools: [...poolRows]
      .sort((a, b) => b.reserveUsd - a.reserveUsd)
      .slice(0, 20),
    poolCountReturned: poolRows.length,
    oldestReturnedPoolAgeHours,
    holderCount: toNumber(info.holders?.count),
    holderDistribution: {
      top10,
      next10: toNumber(distribution["11_20"]),
      next20: toNumber(distribution["21_40"]),
      rest: toNumber(distribution.rest),
      lastUpdated: info.holders?.last_updated ?? null,
    },
    unlabeledMaxHolder,
    topHolders: holders.slice(0, 10).map((holder, index) => ({
      rank: toNumber(holder?.rank) ?? index + 1,
      address: holder?.address ?? null,
      label: holder?.label ?? null,
      percentage: toNumber(holder?.percentage),
      valueUsd: toNumber(holder?.value),
    })),
    developerHoldingPercentage: toNumber(info.developer_holding_percentage),
    launchpad: normalizeLaunchpad(token, info),
    mintAuthority: info.mint_authority ?? null,
    freezeAuthority: info.freeze_authority ?? null,
    honeypot: info.is_honeypot ?? null,
    gtScore: toNumber(info.gt_score),
    gtVerified: info.gt_verified ?? null,
    solanaRpc: solana ? {
      exists: solana.exists ?? null,
      accountType: solana.accountType ?? null,
      ownerProgram: solana.ownerProgram ?? null,
      extensions: Array.isArray(solana.extensions) ? solana.extensions : [],
      mintAuthority: solana.mintAuthority ?? null,
      freezeAuthority: solana.freezeAuthority ?? null,
      error: solana.error ?? null,
    } : null,
    fetchedAt: now.toISOString(),
    statuses: {
      tokenData: raw?.token_data?.status ?? null,
      tokenInfo: raw?.token_info?.status ?? null,
      tokenPools: raw?.token_pools?.status ?? null,
      topHolders: raw?.top_holders?.status ?? null,
    },
  };
}

export function evaluateRisk(evidence, plannedCapitalUsd) {
  const planned = toNumber(plannedCapitalUsd);
  const isReference = REFERENCE_MINTS.has(evidence.mint);
  const effective = evidence.effectiveLiquidityUsd;
  const volume = evidence.volumeH24Usd;
  const primaryAge = evidence.primaryPool?.ageHours ?? null;
  const top10 = evidence.holderDistribution?.top10 ?? null;
  const dev = evidence.developerHoldingPercentage;
  const recentMove = analyzeRecentMove(evidence);
  const launchpad = evidence.launchpad ?? {
    status: "not_reported",
    graduationPercentage: null,
    completed: null,
    completedAt: null,
    migratedDestinationPoolAddress: null,
  };

  let suggestedMaxUsd = null;
  let bindingConstraint = null;
  let liquidityCapUsd = effective === null ? null : 0.005 * effective;
  let volumeCapUsd = volume === null ? null : 0.02 * volume;
  let preAgeHaircutSuggestedMaxUsd = null;
  let ageHaircutFactor = 1;
  if (primaryAge === null) ageHaircutFactor = 0.5;
  else if (primaryAge < 24) ageHaircutFactor = 0.25;
  else if (primaryAge < 7 * 24) ageHaircutFactor = 0.5;
  if (effective !== null && effective < 10_000) {
    suggestedMaxUsd = 0;
    bindingConstraint = "effective liquidity below $10,000";
  } else if (effective !== null && volume !== null) {
    suggestedMaxUsd = Math.min(liquidityCapUsd, volumeCapUsd);
    preAgeHaircutSuggestedMaxUsd = suggestedMaxUsd;
    bindingConstraint =
      liquidityCapUsd <= volumeCapUsd
        ? "0.5% effective liquidity"
        : "2% 24h volume";
    if (ageHaircutFactor < 1) {
      suggestedMaxUsd *= ageHaircutFactor;
      bindingConstraint +=
        primaryAge === null
          ? ", halved because primary-pool age is unavailable"
          : `, reduced for primary-pool age (x${ageHaircutFactor})`;
    }
  }

  const vlToken =
    volume !== null && evidence.totalReserveUsd
      ? volume / evidence.totalReserveUsd
      : volume !== null && effective
        ? volume / effective
        : null;
  const vlPool =
    evidence.primaryPool?.volumeH24Usd !== null &&
    evidence.primaryPool?.volumeH24Usd !== undefined &&
    evidence.primaryPool?.reserveUsd
      ? evidence.primaryPool.volumeH24Usd / evidence.primaryPool.reserveUsd
      : null;

  const avoid = [];
  const caution = [];
  const notes = [];
  const normalizeAuthority = (value) => {
    if (value === true) return "yes";
    if (value === false) return "no";
    return typeof value === "string" ? value.toLowerCase() : null;
  };
  const cgMintAuthority = normalizeAuthority(evidence.mintAuthority);
  const cgFreezeAuthority = normalizeAuthority(evidence.freezeAuthority);
  const rpc = evidence.solanaRpc;
  const rpcUsable = rpc && !rpc.error && rpc.exists === true && rpc.accountType === "mint";
  const rpcMintAuthority = rpcUsable ? (rpc.mintAuthority ? "yes" : "no") : null;
  const rpcFreezeAuthority = rpcUsable ? (rpc.freezeAuthority ? "yes" : "no") : null;
  const mintAuthority = rpcMintAuthority ?? cgMintAuthority;
  const freezeAuthority = rpcFreezeAuthority ?? cgFreezeAuthority;
  if (rpc && rpc.error) notes.push("Solana RPC verification was unavailable.");
  if (rpc && !rpc.error && (rpc.exists !== true || rpc.accountType !== "mint")) {
    avoid.push("Solana RPC does not confirm this address as a mint account.");
  }
  if (rpcUsable && cgMintAuthority && rpcMintAuthority !== cgMintAuthority) {
    notes.push("CoinGecko and Solana RPC disagree on mint authority; RPC was used.");
  }
  if (rpcUsable && cgFreezeAuthority && rpcFreezeAuthority !== cgFreezeAuthority) {
    notes.push("CoinGecko and Solana RPC disagree on freeze authority; RPC was used.");
  }

  const extensions = Array.isArray(rpc?.extensions) ? rpc.extensions : [];
  const extensionKeys = extensions.map(extensionKey);
  const dangerousExtensions = extensions.filter((name) =>
    DANGEROUS_EXTENSIONS.has(extensionKey(name)),
  );
  const cautionExtensions = extensions.filter((name) =>
    CAUTION_EXTENSIONS.has(extensionKey(name)),
  );
  const unknownExtensions = extensions.filter((name) => {
    const key = extensionKey(name);
    return (
      !DANGEROUS_EXTENSIONS.has(key) &&
      !CAUTION_EXTENSIONS.has(key) &&
      !BENIGN_EXTENSIONS.has(key)
    );
  });
  const onlyBenignExtensions = extensionKeys.every((key) =>
    BENIGN_EXTENSIONS.has(key),
  );
  const classicSpl = rpcUsable && rpc.ownerProgram === CLASSIC_TOKEN_PROGRAM;
  const token2022 = rpcUsable && rpc.ownerProgram === TOKEN_2022_PROGRAM;
  const authoritiesRevoked =
    mintAuthority === "no" && freezeAuthority === "no";
  const honeypotUnknownWaived =
    authoritiesRevoked &&
    (classicSpl || (token2022 && onlyBenignExtensions));

  if (!evidence.primaryPool || effective === null) {
    avoid.push("Core pool or liquidity evidence is missing.");
  } else if (effective < 10_000) {
    avoid.push("Effective liquidity is below $10,000.");
  }
  if (evidence.honeypot === true || String(evidence.honeypot).toLowerCase() === "true") {
    avoid.push("CoinGecko reports a honeypot.");
  }
  if (
    !isReference &&
    (mintAuthority === "yes" || freezeAuthority === "yes")
  ) {
    avoid.push("Mint or freeze authority is still active.");
  }
  if (planned !== null && suggestedMaxUsd !== null && suggestedMaxUsd > 0 && planned > 3 * suggestedMaxUsd) {
    avoid.push("Planned capital is more than 3x the tradability cap.");
  }
  if (dev !== null && dev > 10) {
    avoid.push("Developer holding is above 10%.");
  }
  for (const name of dangerousExtensions) {
    avoid.push(`Dangerous Token-2022 extension detected: ${name}.`);
  }
  if (
    top10 !== null &&
    top10 > 80 &&
    ((primaryAge !== null && primaryAge < 7 * 24) ||
      (effective !== null && effective < 100_000))
  ) {
    avoid.push("Top 10 holders exceed 80% with a young primary pool or thin liquidity.");
  }

  if (volume === null) caution.push("24-hour volume evidence is unavailable.");
  if (planned !== null && suggestedMaxUsd !== null && suggestedMaxUsd > 0 && planned > suggestedMaxUsd) {
    caution.push("Planned capital is above the tradability cap.");
  }
  if (
    !["yes", "no"].includes(mintAuthority) ||
    !["yes", "no"].includes(freezeAuthority)
  ) {
    caution.push("Incomplete data: mint or freeze authority status is unknown.");
  }
  if (primaryAge === null) {
    caution.push("Incomplete data: primary pool age is unavailable.");
  } else if (primaryAge < 24) {
    caution.push("Primary pool is younger than 24 hours.");
  } else if (primaryAge < 7 * 24) {
    caution.push("Primary pool is younger than 7 days.");
  }
  if (top10 === null || top10 === 0) {
    caution.push("Incomplete data: holder concentration data is unavailable.");
  } else if (top10 > 50) {
    caution.push("Top 10 raw holder concentration is above 50%.");
  }
  if (evidence.unlabeledMaxHolder !== null && evidence.unlabeledMaxHolder > 30) {
    caution.push("One unlabeled holder exceeds 30%; verify whether it is a pool, lock, exchange, or whale wallet.");
  } else if (evidence.unlabeledMaxHolder !== null && evidence.unlabeledMaxHolder > 15) {
    caution.push("One unlabeled holder exceeds 15%.");
  }
  if (dev !== null && dev >= 5 && dev <= 10) {
    caution.push("Developer holding is between 5% and 10%.");
  }
  for (const name of cautionExtensions) {
    caution.push(`Token-2022 extension needs verification: ${name}.`);
  }
  for (const name of unknownExtensions) {
    caution.push(`Unverified Token-2022 extension detected: ${name}.`);
  }
  if (
    String(evidence.honeypot).toLowerCase() === "unknown" &&
    !honeypotUnknownWaived
  ) {
    caution.push("Honeypot status is unknown and transfer behavior is unverified.");
  }
  if (vlToken !== null && vlToken > 25) {
    caution.push("Token volume/liquidity ratio is above 25.");
  }
  if (vlPool !== null && vlPool > 15) {
    caution.push("Primary-pool volume/liquidity ratio is above 15.");
  }
  if (vlToken !== null && vlToken < 0.05) {
    caution.push("Token volume/liquidity ratio is below 0.05.");
  }
  if (recentMove.state === "sharp_drop") {
    caution.push("Recent primary-pool move is a sharp drop; entry and exit prices can shift quickly.");
  } else if (recentMove.state === "sharp_surge") {
    caution.push("Recent primary-pool move is a sharp surge; entry and exit prices can shift quickly.");
  } else if (recentMove.state === "whipsaw") {
    caution.push("Recent primary-pool move is a sharp whipsaw; entry and exit prices can shift quickly.");
  }
  if (launchpad.status === "bonding_curve") {
    caution.push("Token is still on the launchpad bonding curve or migration is not confirmed complete; pre-migration liquidity can be thin and migration can disrupt trading.");
  }

  if (isReference) {
    notes.push(
      `${REFERENCE_MINTS.get(evidence.mint)} is a reference asset, not a long-tail token. Issuer authority is shown for context.`,
    );
  }
  if (launchpad.status === "graduated") {
    notes.push("Launchpad migration is reported complete; that does not mean low risk or stable liquidity.");
  }
  if (String(evidence.honeypot).toLowerCase() === "unknown" && honeypotUnknownWaived) {
    notes.push("Honeypot feed is unavailable; authorities are revoked and no dangerous token-program transfer control was detected, but a live sell simulation was not run.");
  }
  if (dev === null) {
    notes.push("Developer holding is unavailable; unavailable or low developer holding does not rule out bundled or insider wallets.");
  } else if (dev < 5) {
    notes.push("Low developer holding does not rule out bundled or insider wallets.");
  }
  if (evidence.reserveFallback) {
    notes.push("Token-level total reserve was missing, so primary-pool reserve was used.");
  }
  if (evidence.volumeFallback) {
    notes.push("Token-level volume was missing, so primary-pool volume was used.");
  }
  if (evidence.totalReserveUsd && evidence.primaryPool) {
    const ratio = evidence.primaryPool.reserveUsd / evidence.totalReserveUsd;
    if (ratio < 0.25) notes.push("Liquidity is fragmented across returned pools.");
    if (ratio > 1.2) {
      notes.push("Primary-pool reserve exceeds token-level total reserve; the smaller figure anchors the tradability cap.");
    }
  }
  if (top10 !== null && top10 !== 0) {
    notes.push("Raw holder concentration can include LP, exchange, treasury, and contract wallets.");
  }

  if (isReference) {
    if (top10 !== null && top10 > 50) notes.push("Top 10 raw holder concentration is above 50%.");
    if (evidence.unlabeledMaxHolder !== null && evidence.unlabeledMaxHolder > 30) {
      notes.push("One unlabeled holder exceeds 30%; verify whether it is a pool, lock, exchange, or whale wallet.");
    } else if (evidence.unlabeledMaxHolder !== null && evidence.unlabeledMaxHolder > 15) {
      notes.push("One unlabeled holder exceeds 15%.");
    }
    const retainedAvoid = avoid.filter(
      (reason) =>
        reason === "CoinGecko reports a honeypot." ||
        reason.startsWith("Dangerous Token-2022 extension detected:") ||
        reason === "Solana RPC does not confirm this address as a mint account.",
    );
    avoid.length = 0;
    avoid.push(...retainedAvoid);
    caution.length = 0;
  }
  const verdict =
    isReference && avoid.length === 0
      ? "reference"
      : avoid.length
        ? "avoid"
        : caution.length
          ? "caution"
          : "consider";

  return {
    verdict,
    plannedCapitalUsd: planned,
    suggestedMaxUsd,
    liquidityCapUsd,
    volumeCapUsd,
    preAgeHaircutSuggestedMaxUsd,
    ageHaircutFactor,
    // Compatibility aliases for older saved evaluations.
    preHalvingSuggestedMaxUsd: preAgeHaircutSuggestedMaxUsd,
    youngPoolHalved: ageHaircutFactor < 1,
    bindingConstraint,
    plannedPctEffectiveLiquidity:
      planned !== null && effective ? (planned / effective) * 100 : null,
    plannedPctVolume:
      planned !== null && volume ? (planned / volume) * 100 : null,
    capitalMultiple:
      planned !== null && suggestedMaxUsd
        ? planned / suggestedMaxUsd
        : null,
    vlToken,
    vlPool,
    recentMove,
    launchpad,
    avoidReasons: avoid,
    cautionReasons: caution,
    notes,
    notChecked: [
      "LP burn/lock status",
      "wallet bundling, snipers, and insiders",
      "deployer history",
      "concentrated-liquidity depth",
      "live sell-quote simulation",
    ],
  };
}


export function estimateTradeCosts(plannedCapitalUsd, effectiveLiquidityUsd, tradabilityCapUsd) {
  const planned = toNumber(plannedCapitalUsd);
  const liquidity = toNumber(effectiveLiquidityUsd);
  const cap = toNumber(tradabilityCapUsd);
  if (planned === null || planned <= 0) return null;
  const assumptions = [
    { key: "low", feePerSide: 0.0025, fixedRoundTripUsd: 0.02 },
    { key: "typical", feePerSide: 0.005, fixedRoundTripUsd: 0.05 },
    { key: "high", feePerSide: 0.01, fixedRoundTripUsd: 0.15 },
  ];
  const scenarios = assumptions.map(({ key, feePerSide, fixedRoundTripUsd }) => {
    const costUsd = planned * (2 * feePerSide - feePerSide ** 2) + fixedRoundTripUsd;
    return {
      key,
      feePerSidePct: feePerSide * 100,
      fixedRoundTripUsd,
      costUsd,
      costPct: (costUsd / planned) * 100,
      breakEvenPct: ((1 + fixedRoundTripUsd / planned) / (1 - feePerSide) ** 2 - 1) * 100,
    };
  });
  // Downside cards use the typical fee scenario on both sides plus a rough
  // constant-product impact estimate. They are not a live quote, and a real
  // crash can have worse slippage if liquidity is withdrawn.
  const typical = assumptions[1];
  const fixedPerSideUsd = typical.fixedRoundTripUsd / 2;
  const impactAvailable = liquidity !== null && liquidity > 0;
  const entryBaseUsd = Math.max(0, planned - fixedPerSideUsd);
  const entryImpact = impactAvailable
    ? entryBaseUsd / (liquidity / 2 + entryBaseUsd)
    : 0;
  const entryNetUsd = entryBaseUsd * (1 - typical.feePerSide) * (1 - entryImpact);
  const downside = [30, 50, 90, 100].map((dropPct) => {
    const drop = dropPct / 100;
    const grossRemainingUsd = planned * (1 - drop);
    if (dropPct >= 100) {
      return {
        dropPct,
        grossRemainingUsd: 0,
        remainingUsd: 0,
        lossUsd: planned,
        costDragUsd: 0,
        recoveryPct: null,
      };
    }
    const grossAfterDropUsd = entryNetUsd * (1 - drop);
    const scaledHalfLiquidity = impactAvailable
      ? (liquidity / 2) * Math.sqrt(1 - drop)
      : null;
    const exitImpact =
      scaledHalfLiquidity !== null && scaledHalfLiquidity + grossAfterDropUsd > 0
        ? grossAfterDropUsd / (scaledHalfLiquidity + grossAfterDropUsd)
        : 0;
    const remainingUsd = Math.max(
      0,
      grossAfterDropUsd * (1 - typical.feePerSide) * (1 - exitImpact) -
        fixedPerSideUsd,
    );
    return {
      dropPct,
      grossRemainingUsd,
      remainingUsd,
      lossUsd: planned - remainingUsd,
      costDragUsd: Math.max(0, grossRemainingUsd - remainingUsd),
      recoveryPct:
        remainingUsd >= 0.01 ? (planned / remainingUsd - 1) * 100 : null,
    };
  });

  return {
    plannedCapitalUsd: planned,
    scenarios,
    downside,
    downsideAssumptions: {
      feePerSidePct: typical.feePerSide * 100,
      fixedPerSideUsd,
      impactAvailable,
    },
    pctOfCap: cap && cap > 0 ? (planned / cap) * 100 : null,
    pctOfLiquidity: liquidity && liquidity > 0 ? (planned / liquidity) * 100 : null,
    roughSizeImpactPct:
      liquidity && liquidity > 0 ? (planned / (liquidity / 2 + planned)) * 100 : null,
    smallCapital: planned <= 25 || scenarios[2].costPct >= 3,
  };
}

export function estimateEntry(plannedCapitalUsd, snapshotPriceUsd) {
  const planned = toNumber(plannedCapitalUsd);
  const price = toNumber(snapshotPriceUsd);
  if (planned === null || planned <= 0 || price === null || price <= 0) return null;
  const snapshotTokens = planned / price;
  return {
    plannedCapitalUsd: planned,
    snapshotPriceUsd: price,
    snapshotTokens,
    scenarios: [0, 10, 25, 50, 100, 150].map((priceRisePct) => ({
      priceRisePct,
      fillPriceUsd: price * (1 + priceRisePct / 100),
      tokens: snapshotTokens / (1 + priceRisePct / 100),
      pctOfSnapshot: 100 / (1 + priceRisePct / 100),
      fewerPct: (1 - 1 / (1 + priceRisePct / 100)) * 100,
    })),
  };
}

export function analyzeTape(evidence) {
  const pool = evidence?.primaryPool ?? null;
  const changes = pool?.priceChanges ?? {};
  const volumes = pool?.volumes ?? {};
  const transactions = pool?.transactions ?? {};
  const m5 = toNumber(changes.m5);
  const m15 = toNumber(changes.m15);
  const h1Change = toNumber(changes.h1);
  let velocity = "unknown";
  if (m5 !== null || m15 !== null || h1Change !== null) {
    velocity = "calm";
    if (
      (m5 !== null && Math.abs(m5) >= 3) ||
      (h1Change !== null && Math.abs(h1Change) >= 10)
    ) velocity = "active";
    if (
      (m5 !== null && Math.abs(m5) >= 10) ||
      (m15 !== null && Math.abs(m15) >= 20)
    ) velocity = "fast";
    if (
      (m5 !== null && Math.abs(m5) >= 25) ||
      (m15 !== null && Math.abs(m15) >= 40)
    ) velocity = "extreme";
  }

  const age = toNumber(pool?.ageHours);
  const volumeH1 = toNumber(volumes.h1);
  const volumeH24 = toNumber(volumes.h24);
  const baselineHours = age === null ? null : Math.min(Math.max(age, 0), 24);
  const volumePace =
    volumeH1 !== null && volumeH24 !== null && volumeH24 > 0 && baselineHours >= 1
      ? (volumeH1 * baselineHours) / volumeH24
      : null;
  const paceLabel =
    volumePace === null
      ? "unknown"
      : volumePace > 2.5
        ? "accelerating"
        : volumePace < 0.3
          ? "fading"
          : "steady";

  const flow = (window) => {
    const row = transactions[window] ?? {};
    const buys = toNumber(row.buys);
    const sells = toNumber(row.sells);
    const buyers = toNumber(row.buyers);
    const sellers = toNumber(row.sellers);
    const uniqueTraders = toNumber(row.uniqueTraders);
    const txCount = buys !== null && sells !== null ? buys + sells : null;
    const walletCount = buyers !== null && sellers !== null ? buyers + sellers : null;
    const volume = toNumber(volumes[window]);
    return {
      buys,
      sells,
      buyers,
      sellers,
      uniqueTraders,
      txCount,
      buyTxSharePct: txCount ? (buys / txCount) * 100 : null,
      buyerSharePct: walletCount ? (buyers / walletCount) * 100 : null,
      txPerTrader:
        txCount !== null && uniqueTraders ? txCount / uniqueTraders : null,
      averageTradeUsd: volume !== null && txCount ? volume / txCount : null,
    };
  };
  const h1 = flow("h1");
  const h24 = flow("h24");
  const liquidity = toNumber(evidence?.effectiveLiquidityUsd);
  const turnoverH24 =
    volumeH24 !== null && liquidity ? volumeH24 / liquidity : null;
  const flags = [];
  if (
    (h1.txPerTrader !== null && h1.txPerTrader > 5) ||
    (h24.txPerTrader !== null && h24.txPerTrader > 10)
  ) flags.push("repeat-wallets");
  if (
    h1.averageTradeUsd !== null &&
    h1.averageTradeUsd < 20 &&
    h1.txCount !== null &&
    h1.txCount >= 50
  ) flags.push("micro-transactions");
  if (turnoverH24 !== null && turnoverH24 > 10) flags.push("high-turnover");
  if (
    h1.buyTxSharePct !== null &&
    h1.buyerSharePct !== null &&
    Math.abs(h1.buyTxSharePct - h1.buyerSharePct) >= 20
  ) flags.push("count-divergence");

  return {
    velocity,
    volumePace,
    paceLabel,
    h1,
    h24,
    turnoverH24,
    flags,
  };
}
