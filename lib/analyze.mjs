import { createHash } from "node:crypto";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { evaluateRisk, normalizeEvidence } from "../public/risk.js";
import { evaluatePilot, normalizeMarket } from "../public/pilot.js";

const execFileAsync = promisify(execFile);
const CACHE_TTL_MS = 45_000;
const CACHE_MAX_ENTRIES = 200;
const POPULAR_EXCLUDED_MINTS = new Set([
  "So11111111111111111111111111111111111111112",
  "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
  "Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB",
  "2b1kV6DkPAnxd5ixfnxCpjxmKwqjjaYmCZfHsFu24GXo",
  "J1toso1uCk3RLmjorhTtrVwY9HJ7X8V9yYac6Y7kGCPn",
  "mSoLzYCxHdYgdzU16g5QSh3i5K3z3KZK7ytfqcJm7So",
  "jupSoLaHXQiZZTSfEWMTRRgpnyFm8f6sZdosWBxN",
  "3NZ9JMVBmGAqocybic2c7LQCJScmgsAZ6vQqTDzcqmJh",
  "7vfCXTUXx5WJV5JADk17DUJ4ksgau7utNKj4b963voxs",
]);
const POPULAR_EXCLUDED_SYMBOLS = new Set([
  "sol", "wsol", "usdc", "usdt", "pyusd", "jitosol", "msol", "jupsol", "wbtc", "weth",
]);

function safeImageUrl(value) {
  try {
    const url = new URL(value);
    const allowedHosts = new Set([
      "coin-images.coingecko.com",
      "assets.geckoterminal.com",
    ]);
    return url.protocol === "https:" && allowedHosts.has(url.hostname)
      ? url.toString()
      : null;
  } catch {
    return null;
  }
}

function numberOrNull(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

export function normalizePopularPools(payload) {
  const pools = Array.isArray(payload?.data) ? payload.data : [];
  const included = new Map(
    (Array.isArray(payload?.included) ? payload.included : []).map((item) => [item.id, item]),
  );
  const candidates = [];
  pools.forEach((pool, index) => {
    const attributes = pool?.attributes || {};
    const reserveUsd = numberOrNull(attributes.reserve_in_usd);
    const volumeH24Usd = numberOrNull(attributes.volume_usd?.h24);
    const sides = ["base_token", "quote_token"].map((side) => {
      const relationship = pool?.relationships?.[side]?.data;
      const token = included.get(relationship?.id);
      const tokenAttributes = token?.attributes || {};
      const mint = tokenAttributes.address || String(relationship?.id || "").replace(/^solana_/, "");
      return { side, mint, tokenAttributes };
    });
    const chosen = sides.find(
      ({ mint, tokenAttributes }) =>
        mint &&
        !POPULAR_EXCLUDED_MINTS.has(mint) &&
        !POPULAR_EXCLUDED_SYMBOLS.has(String(tokenAttributes.symbol || "").toLowerCase()),
    );
    if (!chosen || !isLikelyMint(chosen.mint) || reserveUsd === null || volumeH24Usd === null) return;
    candidates.push({
      rank: index + 1,
      mint: chosen.mint,
      symbol: chosen.tokenAttributes.symbol || "Token",
      name: chosen.tokenAttributes.name || chosen.tokenAttributes.symbol || "Token",
      imageUrl: safeImageUrl(chosen.tokenAttributes.image_url),
      priceUsd: numberOrNull(
        chosen.side === "base_token"
          ? attributes.base_token_price_usd
          : attributes.quote_token_price_usd,
      ),
      priceChangeH24:
        chosen.side === "base_token"
          ? numberOrNull(attributes.price_change_percentage?.h24)
          : null,
      volumeH24Usd,
      reserveUsd,
      poolAddress: attributes.address || null,
      tokenSide: chosen.side === "base_token" ? "base" : "quote",
      priceChangeH1:
        chosen.side === "base_token"
          ? numberOrNull(attributes.price_change_percentage?.h1)
          : null,
      poolName: attributes.name || null,
      dex: pool?.relationships?.dex?.data?.id || null,
    });
  });

  const selected = [];
  const seen = new Set();
  const tiers = [
    { reserve: 50_000, volume: 500_000 },
    { reserve: 25_000, volume: 100_000 },
  ];
  for (const tier of tiers) {
    for (const candidate of candidates) {
      if (selected.length >= 4) break;
      if (seen.has(candidate.mint)) continue;
      if (candidate.reserveUsd < tier.reserve || candidate.volumeH24Usd < tier.volume) continue;
      seen.add(candidate.mint);
      selected.push(candidate);
    }
  }
  return selected;
}

export function isLikelyMint(value) {
  return /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(value);
}

export function createRateLimiter({
  windowMs = 60_000,
  maxPerKey = 30,
  maxGlobal = 120,
} = {}) {
  const buckets = new Map();
  let globalBucket = { startedAt: null, count: 0 };

  return function allow(key, now = Date.now()) {
    if (
      globalBucket.startedAt === null ||
      now - globalBucket.startedAt >= windowMs
    ) {
      globalBucket = { startedAt: now, count: 0 };
    }
    const bucketKey = String(key || "unknown");
    let bucket = buckets.get(bucketKey);
    if (!bucket || now - bucket.startedAt >= windowMs) {
      bucket = { startedAt: now, count: 0 };
      buckets.set(bucketKey, bucket);
    }
    if (bucket.count >= maxPerKey || globalBucket.count >= maxGlobal) {
      return false;
    }
    bucket.count += 1;
    globalBucket.count += 1;
    if (buckets.size > 1_000) {
      for (const [candidate, value] of buckets) {
        if (now - value.startedAt >= windowMs) buckets.delete(candidate);
      }
    }
    return true;
  };
}

export function createAnalyzer({
  coingeckoApiKey = "",
  localHelper = "",
  solanaRpcUrl = "https://api.mainnet-beta.solana.com",
} = {}) {
  const cache = new Map();
  const inFlight = new Map();
  let popularCache = null;
  let popularInFlight = null;

  async function fetchCoinGeckoPath(path) {
    const response = await fetch(
      `https://pro-api.coingecko.com/api/v3${path}`,
      {
        headers: {
          accept: "application/json",
          "x-cg-pro-api-key": coingeckoApiKey,
        },
        redirect: "error",
        signal: AbortSignal.timeout(10_000),
      },
    );
    let data = null;
    try {
      data = await response.json();
    } catch {
      data = { error: "CoinGecko returned a non-JSON response." };
    }
    return { status: response.status, data };
  }

  async function fetchCoinGeckoWithKey(mint) {
    const paths = {
      token_data: `/onchain/networks/solana/tokens/${mint}`,
      token_info: `/onchain/networks/solana/tokens/${mint}/info`,
      token_pools: `/onchain/networks/solana/tokens/${mint}/pools`,
      top_holders: `/onchain/networks/solana/tokens/${mint}/top_holders?holders=10`,
    };
    const entries = await Promise.all(
      Object.entries(paths).map(async ([name, path]) => [
        name,
        await fetchCoinGeckoPath(path),
      ]),
    );
    return Object.fromEntries(entries);
  }

  async function fetchPopularWithKey() {
    return fetchCoinGeckoPath(
      "/onchain/networks/solana/trending_pools?include=base_token,quote_token,dex&page=1",
    );
  }

  function primaryPoolFromRaw(raw, mint) {
    const pools = Array.isArray(raw?.token_pools?.data?.data)
      ? raw.token_pools.data.data
      : [];
    const relationshipMint = (value) => {
      const id = value?.data?.id;
      return typeof id === "string" && id.includes("_")
        ? id.slice(id.indexOf("_") + 1)
        : null;
    };
    return pools
      .map((pool) => {
        const baseMint = relationshipMint(pool?.relationships?.base_token);
        const quoteMint = relationshipMint(pool?.relationships?.quote_token);
        return {
          address: pool?.attributes?.address ?? null,
          reserveUsd: numberOrNull(pool?.attributes?.reserve_in_usd),
          side: baseMint === mint ? "base" : quoteMint === mint ? "quote" : null,
        };
      })
      .filter((pool) => pool.address && pool.side && pool.reserveUsd !== null)
      .sort((a, b) => b.reserveUsd - a.reserveUsd)[0] ?? null;
  }

  async function fetchMarketWithKey(pool) {
    if (!pool) return { pool_ohlcv: null, pool_trades: null };
    const [pool_ohlcv, pool_trades] = await Promise.all([
      fetchCoinGeckoPath(
        `/onchain/networks/solana/pools/${pool.address}/ohlcv/minute?aggregate=15&limit=160&currency=usd&token=${pool.side}&include_empty_intervals=true`,
      ),
      fetchCoinGeckoPath(
        `/onchain/networks/solana/pools/${pool.address}/trades?token=${pool.side}&include_anomalous=true&per_page=100`,
      ),
    ]);
    return { pool_ohlcv, pool_trades };
  }

  async function fetchMarketWithLocalHelper(pool) {
    if (!pool) return { pool_ohlcv: null, pool_trades: null };
    const { stdout } = await execFileAsync(
      "python3",
      [localHelper, "pool", pool.address, "--side", pool.side, "--limit", "160"],
      { timeout: 60_000, maxBuffer: 10 * 1024 * 1024 },
    );
    return JSON.parse(stdout);
  }

  async function fetchPopularWithLocalHelper() {
    const { stdout } = await execFileAsync(
      "python3",
      [localHelper, "pools", "trending", "--page", "1"],
      { timeout: 60_000, maxBuffer: 10 * 1024 * 1024 },
    );
    return JSON.parse(stdout);
  }

  async function fetchCoinGeckoWithLocalHelper(mint) {
    const { stdout } = await execFileAsync(
      "python3",
      [localHelper, "token", mint, "--holders", "10"],
      { timeout: 60_000, maxBuffer: 10 * 1024 * 1024 },
    );
    return JSON.parse(stdout);
  }

  async function fetchSolanaMint(mint) {
    try {
      const response = await fetch(solanaRpcUrl, {
        method: "POST",
        headers: { "content-type": "application/json" },
        signal: AbortSignal.timeout(10_000),
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 1,
          method: "getAccountInfo",
          params: [mint, { encoding: "jsonParsed" }],
        }),
      });
      const payload = await response.json();
      const value = payload?.result?.value ?? null;
      const parsed = value?.data?.parsed ?? null;
      const info = parsed?.info ?? {};
      return {
        status: response.status,
        exists: Boolean(value),
        ownerProgram: value?.owner ?? null,
        accountType: parsed?.type ?? null,
        mintAuthority: info.mintAuthority ?? null,
        freezeAuthority: info.freezeAuthority ?? null,
        supply: info.supply ?? null,
        decimals: info.decimals ?? null,
        extensions: Array.isArray(info.extensions)
          ? info.extensions
              .map((extension) => extension.extension)
              .filter(Boolean)
          : [],
        slot: payload?.result?.context?.slot ?? null,
        error: payload?.error?.message ?? null,
      };
    } catch (error) {
      return {
        status: null,
        exists: null,
        ownerProgram: null,
        accountType: null,
        mintAuthority: null,
        freezeAuthority: null,
        supply: null,
        decimals: null,
        extensions: [],
        slot: null,
        error: error instanceof Error ? error.message : "Solana RPC failed.",
      };
    }
  }

  async function loadEvidence(mint) {
    const cached = cache.get(mint);
    if (cached && Date.now() - cached.at < CACHE_TTL_MS) return cached;
    if (inFlight.has(mint)) return inFlight.get(mint);

    const promise = (async () => {
      const [raw, solana] = await Promise.all([
        coingeckoApiKey
          ? fetchCoinGeckoWithKey(mint)
          : localHelper
            ? fetchCoinGeckoWithLocalHelper(mint)
            : Promise.reject(new Error("CoinGecko API key is not configured.")),
        fetchSolanaMint(mint),
      ]);
      const pool = primaryPoolFromRaw(raw, mint);
      let marketRaw = { pool_ohlcv: null, pool_trades: null };
      try {
        marketRaw = coingeckoApiKey
          ? await fetchMarketWithKey(pool)
          : localHelper
            ? await fetchMarketWithLocalHelper(pool)
            : marketRaw;
      } catch {
        marketRaw = { pool_ohlcv: null, pool_trades: null };
      }
      const entry = { at: Date.now(), raw, solana, marketRaw };
      const requiredStatuses = [
        raw?.token_data?.status,
        raw?.token_info?.status,
        raw?.token_pools?.status,
      ];
      const marketOk = !pool || marketRaw?.pool_ohlcv?.status === 200;
      if (requiredStatuses.every((status) => status === 200) && marketOk && !solana.error) {
        cache.set(mint, entry);
        while (cache.size > CACHE_MAX_ENTRIES) {
          cache.delete(cache.keys().next().value);
        }
      }
      return entry;
    })();
    inFlight.set(mint, promise);
    try {
      return await promise;
    } finally {
      inFlight.delete(mint);
    }
  }

  async function analyze(mintValue, capitalValue, options = {}) {
    const mint = String(mintValue || "").trim();
    const capital = Number(capitalValue ?? 500);
    const equityUsd = Number(options.equityUsd ?? 1000);
    const riskPct = Number(options.riskPct ?? 1.5);
    if (!isLikelyMint(mint)) {
      return {
        status: 400,
        payload: { error: "Enter a valid Solana token mint address." },
        cacheControl: "no-store",
      };
    }
    if (!Number.isFinite(capital) || capital <= 0 || capital > 10_000_000) {
      return {
        status: 400,
        payload: {
          error: "Planned capital must be between $1 and $10,000,000.",
        },
        cacheControl: "no-store",
      };
    }

    try {
      const { raw, solana, marketRaw, at } = await loadEvidence(mint);
      const statuses = [
        raw?.token_data?.status,
        raw?.token_info?.status,
        raw?.token_pools?.status,
      ];
      if (statuses.some((status) => status !== 200)) {
        const notFound = statuses.every((status) => status === 404);
        return {
          status: notFound ? 404 : 502,
          payload: {
            error: notFound
              ? "CoinGecko does not have data for this mint."
              : "CoinGecko data is temporarily unavailable. Please retry shortly.",
          },
          cacheControl: "no-store",
        };
      }
      const fetchedAt = new Date(at);
      const evidence = normalizeEvidence(raw, mint, fetchedAt, solana);
      const evaluation = evaluateRisk(evidence, capital);
      const market = normalizeMarket(
        marketRaw?.pool_ohlcv,
        marketRaw?.pool_trades,
        fetchedAt,
      );
      const pilot = evaluatePilot({
        evidence,
        evaluation,
        market,
        equityUsd,
        riskPct,
        now: fetchedAt,
      });
      const hash = (value) => createHash("sha256").update(JSON.stringify(value ?? null)).digest("hex");
      const snapshot = {
        fetchedAt: fetchedAt.toISOString(),
        equityUsd,
        riskPct,
        configVersion: pilot.trace.configVersion,
        sourceHashes: {
          tokenData: hash(raw?.token_data?.data),
          tokenInfo: hash(raw?.token_info?.data),
          tokenPools: hash(raw?.token_pools?.data),
          topHolders: hash(raw?.top_holders?.data),
          ohlcv: hash(marketRaw?.pool_ohlcv?.data),
          trades: hash(marketRaw?.pool_trades?.data),
          solanaRpc: hash(solana),
        },
        evidence,
        evaluation,
        market,
      };
      return {
        status: 200,
        payload: {
          evidence,
          evaluation,
          market,
          pilot,
          snapshot,
          solana,
          sources: {
            coingecko: "CoinGecko API",
            solanaRpc: "Solana mainnet RPC",
          },
        },
        cacheControl: "public, s-maxage=45, stale-while-revalidate=30",
      };
    } catch {
      return {
        status: 502,
        payload: {
          error:
            "Live data could not be loaded. Check the server CoinGecko configuration and try again.",
        },
        cacheControl: "no-store",
      };
    }
  }

  async function popular() {
    if (popularCache && Date.now() - popularCache.at < CACHE_TTL_MS) {
      return popularCache.result;
    }
    if (popularInFlight) return popularInFlight;
    popularInFlight = (async () => {
      try {
        const raw = coingeckoApiKey
          ? await fetchPopularWithKey()
          : localHelper
            ? await fetchPopularWithLocalHelper()
            : null;
        if (!raw || raw.status !== 200) throw new Error("Popular tokens unavailable.");
        const tokens = normalizePopularPools(raw.data);
        if (!tokens.length) throw new Error("Popular tokens unavailable.");
        const result = {
          status: 200,
          payload: {
            tokens,
            updatedAt: new Date().toISOString(),
            source: "CoinGecko Solana trending pools",
          },
          cacheControl: "public, s-maxage=45, stale-while-revalidate=30",
        };
        popularCache = { at: Date.now(), result };
        return result;
      } catch {
        if (popularCache) return popularCache.result;
        return {
          status: 502,
          payload: { error: "Popular tokens are temporarily unavailable." },
          cacheControl: "no-store",
        };
      } finally {
        popularInFlight = null;
      }
    })();
    return popularInFlight;
  }

  return {
    analyze,
    popular,
    coingeckoMode: coingeckoApiKey
      ? "server-env"
      : localHelper
        ? "local-helper"
        : "not-configured",
  };
}
