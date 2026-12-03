export default function handler(request, response) {
  if (!["GET", "HEAD"].includes(request.method || "GET")) {
    response.setHeader("allow", "GET, HEAD");
    return response.status(405).json({ error: "Method not allowed" });
  }
  response.setHeader("cache-control", "no-store");
  return response.status(200).json({
    ok: true,
    coingeckoMode: process.env.COINGECKO_API_KEY
      ? "server-env"
      : "not-configured",
  });
}
