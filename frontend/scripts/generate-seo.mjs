import { readFile, writeFile } from "node:fs/promises";
import { loadEnv } from "vite";
import { normalizeSite, publicRoutes, routeSeo } from "../src/seo/catalog.js";
import { renderHtml, sitemapXml } from "../src/seo/render.js";

const env = { ...loadEnv("production", process.cwd(), ""), ...process.env };
const site = normalizeSite(env.SITE_URL || env.VITE_SITE_URL);
const verification = env.GOOGLE_SITE_VERIFICATION || env.VITE_GOOGLE_SITE_VERIFICATION || "";
const index = await readFile("dist/index.html", "utf8");
if (!index.includes("<!-- SEO_HEAD_START -->") || !index.includes("<!-- SEO_BODY_START -->"))
  throw new Error("SEO markers missing from Vite output");
await Promise.all([
  writeFile("dist/index.html", renderHtml(index, routeSeo("/", site), "/", verification)),
  writeFile("dist/robots.txt", "User-agent: *\nAllow: /\nDisallow: /account\nDisallow: /cart\nDisallow: /login\nDisallow: /register\nSitemap: " + site + "/sitemap.xml\n"),
  writeFile("dist/sitemap.xml", sitemapXml(publicRoutes, site)),
]);
