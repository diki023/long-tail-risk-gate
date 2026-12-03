export const REFERENCE_MINTS = new Map([
  ["EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v", "USDC stablecoin"],
  ["Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB", "USDT stablecoin"],
  ["So11111111111111111111111111111111111111112", "Wrapped SOL"],
]);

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

export function normalizeEvidence(raw, mint, now = new Date(), solana = null) {
  const token = raw?.token_data?.data?.data?.attributes ?? {};
  const info = raw?.token_info?.data?.data?.attributes ?? {};
  const pools = Array.isArray(raw?.token_pools?.data?.data)
    ? raw.token_pools.data.data
    : [];
  const holders =
    raw?.top_holders?.data?.data?.attributes?.holders ?? [];

  const poolRows = pools
    .map((pool) => {
      const attrs = pool?.attributes ?? {};
      return {
        name: attrs.name ?? null,
        address: attrs.address ?? null,
        dex: pool?.relationships?.dex?.data?.id ?? null,
        reserveUsd: toNumber(attrs.reserve_in_usd),
        volumeH24Usd: toNumber(attrs.volume_usd?.h24),
        createdAt: attrs.pool_created_at ?? null,
        ageHours: ageHours(attrs.pool_created_at, now),
        priceChangeH24: toNumber(attrs.price_change_percentage?.h24),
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
      .slice(0, 5),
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
    mintAuthority: info.mint_authority ?? null,
    freezeAuthority: info.freeze_authority ?? null,
    honeypot: info.is_honeypot ?? null,
    gtScore: toNumber(info.gt_score),
    gtVerified: info.gt_verified ?? null,
    solanaRpc: solana ? {
      exists: solana.exists ?? null,
      accountType: solana.accountType ?? null,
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
  const oldestAge = evidence.oldestReturnedPoolAgeHours;
  const primaryAge = evidence.primaryPool?.ageHours ?? null;
  const top10 = evidence.holderDistribution?.top10 ?? null;
  const dev = evidence.developerHoldingPercentage;

  let suggestedMaxUsd = null;
  let bindingConstraint = null;
  let liquidityCapUsd = effective === null ? null : 0.01 * effective;
  let volumeCapUsd = volume === null ? null : 0.05 * volume;
  let preHalvingSuggestedMaxUsd = null;
  let youngPoolHalved = false;
  if (effective !== null && effective < 10_000) {
    suggestedMaxUsd = 0;
    bindingConstraint = "effective liquidity below $10,000";
  } else if (effective !== null && volume !== null) {
    suggestedMaxUsd = Math.min(liquidityCapUsd, volumeCapUsd);
    preHalvingSuggestedMaxUsd = suggestedMaxUsd;
    bindingConstraint =
      liquidityCapUsd <= volumeCapUsd
        ? "1% effective liquidity"
        : "5% 24h volume";
    if (oldestAge !== null && oldestAge < 7 * 24) {
      suggestedMaxUsd *= 0.5;
      youngPoolHalved = true;
      bindingConstraint += ", halved for young returned pools";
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
    avoid.push("Planned capital is more than 3x the suggested maximum.");
  }
  if (dev !== null && dev > 15) {
    avoid.push("Developer holding is above 15%.");
  }
  if (
    top10 !== null &&
    top10 > 80 &&
    ((oldestAge !== null && oldestAge < 7 * 24) ||
      (effective !== null && effective < 100_000))
  ) {
    avoid.push("Top 10 holders exceed 80% with young pools or thin liquidity.");
  }

  if (volume === null) caution.push("24-hour volume evidence is unavailable.");
  if (planned !== null && suggestedMaxUsd !== null && suggestedMaxUsd > 0 && planned > suggestedMaxUsd) {
    caution.push("Planned capital is above the suggested maximum.");
  }
  if (
    !["yes", "no"].includes(mintAuthority) ||
    !["yes", "no"].includes(freezeAuthority)
  ) {
    caution.push("Mint or freeze authority status is unknown.");
  }
  if (oldestAge !== null && oldestAge < 7 * 24) {
    caution.push("Oldest returned pool is younger than 7 days.");
  }
  if (primaryAge !== null && primaryAge < 24) {
    caution.push("Primary pool is younger than 24 hours.");
  }
  if (top10 === null || top10 === 0) {
    caution.push("Holder concentration data is unavailable.");
  } else if (top10 > 50) {
    caution.push("Top 10 raw holder concentration is above 50%.");
  }
  if (evidence.unlabeledMaxHolder !== null && evidence.unlabeledMaxHolder > 15) {
    caution.push("One unlabeled holder exceeds 15%.");
  }
  if (dev !== null && dev >= 5 && dev <= 15) {
    caution.push("Developer holding is between 5% and 15%.");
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

  if (isReference) {
    notes.push(
      `${REFERENCE_MINTS.get(evidence.mint)} is a reference asset, not a long-tail token. Issuer authority is shown for context.`,
    );
  }
  if (String(evidence.honeypot).toLowerCase() === "unknown") {
    notes.push("Honeypot status is unknown; it is not treated as proof of safety.");
  }
  if (dev === null) notes.push("Developer holding is unavailable.");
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
      notes.push("Primary-pool reserve exceeds token-level total reserve; the smaller figure anchors sizing.");
    }
  }
  if (top10 !== null && top10 !== 0) {
    notes.push("Raw holder concentration can include LP, exchange, treasury, and contract wallets.");
  }

  if (isReference) {
    if (top10 !== null && top10 > 50) notes.push("Top 10 raw holder concentration is above 50%.");
    if (evidence.unlabeledMaxHolder !== null && evidence.unlabeledMaxHolder > 15) {
      notes.push("One unlabeled holder exceeds 15%.");
    }
    avoid.length = 0;
    caution.length = 0;
  }
  const verdict = isReference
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
    preHalvingSuggestedMaxUsd,
    youngPoolHalved,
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
    avoidReasons: avoid,
    cautionReasons: caution,
    notes,
  };
}
