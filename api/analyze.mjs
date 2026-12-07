import { createAnalyzer, createRateLimiter } from "../lib/analyze.mjs";

const analyzer = createAnalyzer({
  coingeckoApiKey: process.env.COINGECKO_API_KEY || "",
  solanaRpcUrl:
    process.env.SOLANA_RPC_URL || "https://api.mainnet-beta.solana.com",
});
const allowRequest = createRateLimiter();

export default async function handler(request, response) {
  if (!["GET", "HEAD"].includes(request.method || "GET")) {
    response.setHeader("allow", "GET, HEAD");
    return response.status(405).json({ error: "Method not allowed" });
  }

  const forwardedFor = request.headers["x-forwarded-for"];
  const clientKey = Array.isArray(forwardedFor)
    ? forwardedFor[0]
    : String(forwardedFor || "unknown").split(",")[0].trim();
  if (!allowRequest(clientKey)) {
    response.setHeader("cache-control", "no-store");
    return response.status(429).json({
      error: "Too many analysis requests. Please retry in a minute.",
    });
  }

  const requestUrl = new URL(request.url || "/", "https://localhost");
  const result = await analyzer.analyze(
    requestUrl.searchParams.get("mint"),
    requestUrl.searchParams.get("capital") || 500,
    {
      equityUsd: requestUrl.searchParams.get("equity") || 1000,
      riskPct: requestUrl.searchParams.get("risk") || 1.5,
    },
  );
  response.setHeader("cache-control", result.cacheControl);
  return response.status(result.status).json(result.payload);
}
