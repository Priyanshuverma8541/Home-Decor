import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { normalizeSite } from "../src/seo/catalog.js";
import { managedSeo, resolveSeo } from "../src/seo/resolve.js";
import { renderHtml } from "../src/seo/render.js";

const site = normalizeSite(process.env.SITE_URL || process.env.VITE_SITE_URL);
const api = process.env.SEO_API_URL || process.env.VITE_API_URL || "https://home-decor-0rfj.onrender.com";
export default async function handler(req, res) {
  if (req.method !== "GET" && req.method !== "HEAD") return res.status(405).end();
  const path = typeof req.query.path === "string" ? req.query.path : "/";
  if (!/^\/(?!\/)[a-zA-Z0-9/_-]*$/.test(path) || path.includes("//")) return res.status(404).end();
  const clean = path.replace(/\/+$/, "") || "/";
  try {
    const template = await readFile(join(process.cwd(), "dist", "index.html"), "utf8");
    if (clean.startsWith("/p/") && req.query.previewToken) {
      const { seo } = await resolveSeo("/", site, "");
      res.setHeader("Content-Type", "text/html; charset=utf-8");
      res.setHeader("Cache-Control", "private, no-store");
      return res.status(200).end(req.method === "HEAD" ? "" : renderHtml(template, { ...seo, robots:"noindex,nofollow" }, clean, ""));
    }
    let { seo, status } = await resolveSeo(clean, site, api);
    if (seo.heading === "Page") status = 404;
    if (status === 200 && seo.robots !== "noindex,nofollow") {
      try {
        const cms = await fetch(String(api).replace(/\/+$/, "").replace(/\/api$/, "") + "/api/site-pages/public?path=" + encodeURIComponent(clean), { signal:AbortSignal.timeout(1800) });
        if (cms.ok) {
          const { page } = await cms.json();
          if (page?.seo) seo = managedSeo(seo, page.seo);
        }
      } catch { /* The default route metadata remains available when CMS is offline. */ }
    }
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.setHeader("Cache-Control", status === 200 ? "public, s-maxage=60, stale-while-revalidate=300" : "no-store");
    return res.status(status).end(req.method === "HEAD" ? "" : renderHtml(template, seo, clean, process.env.GOOGLE_SITE_VERIFICATION || process.env.VITE_GOOGLE_SITE_VERIFICATION || ""));
  } catch {
    return res.status(503).send("Page temporarily unavailable");
  }
}
