import { readFile, writeFile, mkdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import { loadEnv } from "vite";
import { normalizeSite, publicRoutes, staticRoutes, routeSeo } from "../src/seo/catalog.js";
import { renderHtml, sitemapXml } from "../src/seo/render.js";

const env = { ...loadEnv("production", process.cwd(), ""), ...process.env };
const site = normalizeSite(env.SITE_URL || env.VITE_SITE_URL);
const verification = env.GOOGLE_SITE_VERIFICATION || env.VITE_GOOGLE_SITE_VERIFICATION || "";
const index = await readFile("dist/index.html", "utf8");
const routing = JSON.parse(await readFile("vercel.json", "utf8"));
const staticRule = routing.routes.find(rule => rule.dest === "/seo-pages/$1.html");
if (!staticRule || staticRoutes.some(path => !new RegExp(staticRule.src).test(path)))
  throw new Error("Update the static route pattern in vercel.json when changing SEO routes");
if (!index.includes("<!-- SEO_HEAD_START -->") || !index.includes("<!-- SEO_BODY_START -->"))
  throw new Error("SEO markers missing from Vite output");
await Promise.all([
  writeFile("dist/index.html", renderHtml(index, routeSeo("/", site), "/", verification)),
  writeFile("dist/robots.txt", "User-agent: *\nAllow: /\nDisallow: /account\nDisallow: /cart\nDisallow: /login\nDisallow: /register\nSitemap: " + site + "/sitemap.xml\n"),
  writeFile("dist/sitemap.xml", sitemapXml(publicRoutes, site)),
]);
// Serve known routes directly from Vercel's static output.
for (const path of staticRoutes) {
  const file = join("dist", "seo-pages", path.slice(1) + ".html");
  await mkdir(dirname(file), { recursive:true });
  await writeFile(file, renderHtml(index, routeSeo(path, site), path, verification));
}
