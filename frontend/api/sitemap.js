import { normalizeSite, publicRoutes } from "../src/seo/catalog.js";
import { sitemapXml, escapeHtml } from "../src/seo/render.js";
export default async function handler(req, res) {
  if (req.method !== "GET" && req.method !== "HEAD") return res.status(405).end();
  const site = normalizeSite(process.env.SITE_URL || process.env.VITE_SITE_URL);
  const api = String(process.env.SEO_API_URL || process.env.VITE_API_URL || "https://home-decor-0rfj.onrender.com").replace(/\/+$/, "").replace(/\/api$/, "");
  const part = typeof req.query.part === "string" ? req.query.part : "";
  const send = (xml, cache = 300) => {
    res.setHeader("Content-Type", "application/xml; charset=utf-8");
    res.setHeader("Cache-Control", "public, s-maxage=" + cache + ", stale-while-revalidate=60");
    return res.status(200).end(req.method === "HEAD" ? "" : xml);
  };
  if (part === "static") return send(sitemapXml(publicRoutes, site));
  if (part && !/^(products|pages|careers|listings|tools)-[1-9][0-9]*$/.test(part)) return res.status(404).end();
  try {
    const match = part.match(/^(products|pages|careers|listings|tools)-([1-9][0-9]*)$/);
    const url = api + "/api/seo/urls" + (match ? "?type=" + match[1] + "&page=" + match[2] : "");
    const response = await fetch(url, { signal:AbortSignal.timeout(5000) });
    if (!response.ok) throw new Error("Sitemap source unavailable");
    const data = await response.json();
    if (match) return send(sitemapXml(data.paths || [], site));
    const names = ["static"];
    for (const [type, count] of Object.entries(data.counts || {}))
      for (let i = 1; i <= Math.ceil(count / data.pageSize); i++) names.push(type + "-" + i);
    return send('<?xml version="1.0" encoding="UTF-8"?><sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
      names.map((name) => "<sitemap><loc>" + escapeHtml(site + "/sitemap-" + name + ".xml") + "</loc></sitemap>").join("") + "</sitemapindex>");
  } catch {
    if (part) return res.status(503).end("Sitemap temporarily unavailable");
    return send(sitemapXml(publicRoutes, site), 30);
  }
}
