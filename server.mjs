import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { createAnalyzer, createRateLimiter } from "./lib/analyze.mjs";

const root = fileURLToPath(new URL(".", import.meta.url));
const publicRoot = join(root, "public");
try {
  const envText = await readFile(join(root, ".env"), "utf8");
  for (const line of envText.split(/\r?\n/)) {
    const match = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (match && process.env[match[1]] === undefined) {
      process.env[match[1]] = match[2];
    }
  }
} catch {}

const port = Number(process.env.PORT || 4173);
const analyzer = createAnalyzer({
  coingeckoApiKey: process.env.COINGECKO_API_KEY || "",
  localHelper: process.env.COINGECKO_LOCAL_HELPER || "",
  solanaRpcUrl:
    process.env.SOLANA_RPC_URL || "https://api.mainnet-beta.solana.com",
});
const allowRequest = createRateLimiter();
const allowPopularRequest = createRateLimiter({ maxPerKey: 60, maxGlobal: 240 });

const mimeTypes = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
};

function sendJson(response, status, payload, cacheControl = "no-store") {
  response.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "cache-control": cacheControl,
  });
  response.end(JSON.stringify(payload));
}

const server = createServer(async (request, response) => {
  if (!["GET", "HEAD"].includes(request.method || "GET")) {
    response.writeHead(405);
    response.end("Method not allowed");
    return;
  }

  let requestUrl;
  try {
    requestUrl = new URL(request.url || "/", "http://localhost");
  } catch {
    response.writeHead(400);
    response.end("Bad request");
    return;
  }

  if (requestUrl.pathname === "/api/analyze") {
    if (!allowRequest(request.socket.remoteAddress || "unknown")) {
      sendJson(response, 429, {
        error: "Too many analysis requests. Please retry in a minute.",
      });
      return;
    }
    const result = await analyzer.analyze(
      requestUrl.searchParams.get("mint"),
      requestUrl.searchParams.get("capital") || 500,
      {
        equityUsd: requestUrl.searchParams.get("equity") || 1000,
        riskPct: requestUrl.searchParams.get("risk") || 1.5,
      },
    );
    sendJson(response, result.status, result.payload, result.cacheControl);
    return;
  }

  if (requestUrl.pathname === "/api/popular") {
    if (!allowPopularRequest(request.socket.remoteAddress || "unknown")) {
      sendJson(response, 429, {
        error: "Too many popular-token requests. Please retry in a minute.",
      });
      return;
    }
    const result = await analyzer.popular();
    sendJson(response, result.status, result.payload, result.cacheControl);
    return;
  }

  if (requestUrl.pathname === "/api/health") {
    sendJson(response, 200, {
      ok: true,
      coingeckoMode: analyzer.coingeckoMode,
    });
    return;
  }

  const requested =
    requestUrl.pathname === "/" ? "index.html" : requestUrl.pathname.slice(1);
  const safePath = normalize(requested).replace(/^(\.\.[/\\])+/, "");
  const filePath = join(publicRoot, safePath);
  if (filePath !== publicRoot && !filePath.startsWith(publicRoot + sep)) {
    response.writeHead(403);
    response.end("Forbidden");
    return;
  }

  try {
    const body = await readFile(filePath);
    response.writeHead(200, {
      "content-type": mimeTypes[extname(filePath)] || "application/octet-stream",
      "cache-control": "no-store",
    });
    response.end(request.method === "HEAD" ? undefined : body);
  } catch {
    response.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
    response.end("Not found");
  }
});

server.listen(port, () => {
  console.log(`Long Tail Pilot listening on http://localhost:${port}`);
});
