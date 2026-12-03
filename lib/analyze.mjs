import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { evaluateRisk, normalizeEvidence } from "../public/risk.js";

const execFileAsync = promisify(execFile);
const CACHE_TTL_MS = 45_000;
const CACHE_MAX_ENTRIES = 200;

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

  async function fetchCoinGeckoWithKey(mint) {
    const paths = {
      token_data: `/onchain/networks/solana/tokens/${mint}`,
      token_info: `/onchain/networks/solana/tokens/${mint}/info`,
      token_pools: `/onchain/networks/solana/tokens/${mint}/pools`,
      top_holders: `/onchain/networks/solana/tokens/${mint}/top_holders?holders=10`,
    };
    const entries = await Promise.all(
      Object.entries(paths).map(async ([name, path]) => {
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
        return [name, { status: response.status, data }];
      }),
    );
    return Object.fromEntries(entries);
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
      const entry = { at: Date.now(), raw, solana };
      cache.set(mint, entry);
      while (cache.size > CACHE_MAX_ENTRIES) {
        cache.delete(cache.keys().next().value);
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

  async function analyze(mintValue, capitalValue) {
    const mint = String(mintValue || "").trim();
    const capital = Number(capitalValue ?? 500);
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
      const { raw, solana } = await loadEvidence(mint);
      const statuses = Object.values(raw).map((entry) => entry.status);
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
      const evidence = normalizeEvidence(raw, mint, new Date(), solana);
      const evaluation = evaluateRisk(evidence, capital);
      return {
        status: 200,
        payload: {
          evidence,
          evaluation,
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

  return {
    analyze,
    coingeckoMode: coingeckoApiKey
      ? "server-env"
      : localHelper
        ? "local-helper"
        : "not-configured",
  };
}
