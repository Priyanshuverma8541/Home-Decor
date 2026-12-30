const DEFAULT_API_ORIGIN = "https://home-decor-0rfj.onrender.com";

function getApiOrigin(env) {
  const value = env.API_ORIGIN || DEFAULT_API_ORIGIN;
  const origin = new URL(value);
  if (origin.protocol !== "https:") {
    throw new Error("API_ORIGIN must use HTTPS.");
  }
  if (origin.pathname !== "/" || origin.search || origin.hash || origin.username || origin.password) {
    throw new Error("API_ORIGIN must contain only an HTTPS origin.");
  }
  return origin;
}

export default {
  async fetch(request, env) {
    let apiOrigin;
    try {
      apiOrigin = getApiOrigin(env);
    } catch (error) {
      console.error("Invalid API_ORIGIN configuration:", error.message);
      return Response.json({ success: false, message: "API gateway is not configured." }, { status: 500 });
    }

    const incoming = new URL(request.url);
    const upstream = new URL(`${incoming.pathname}${incoming.search}`, apiOrigin);

    try {
      // Forward the original request so HTTP bodies, auth/CORS headers, and
      // WebSocket upgrade requests continue to reach the existing Node API.
      return await fetch(new Request(upstream, request));
    } catch (error) {
      console.error("Backend upstream request failed:", error.message);
      return Response.json({ success: false, message: "Backend is temporarily unavailable." }, { status: 502 });
    }
  },
};
