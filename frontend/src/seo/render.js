import { structuredData } from "./resolve.js";
import { brandAreas } from "./catalog.js";
export const escapeHtml = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" })[c]);
export const jsonScript = (value) => JSON.stringify(value).replace(/</g, "\\u003c");
export function headHtml(seo, path, verification = "") {
  const e = escapeHtml;
  return [
    "<title>" + e(seo.title) + "</title>",
    '<meta name="description" content="' + e(seo.description) + '">',
    '<meta name="robots" content="' + e(seo.robots) + '">',
    '<link rel="canonical" href="' + e(seo.canonical) + '">',
    ...Object.entries({ "og:type":seo.product ? "product" : "website", "og:site_name":"Savitri Livings", "og:title":seo.ogTitle || seo.title,
      "og:description":seo.ogDescription || seo.description, "og:url":seo.canonical, "og:image":seo.image }).map(([k,v]) => '<meta property="' + k + '" content="' + e(v) + '">'),
    '<meta name="twitter:card" content="summary_large_image">',
    ...(verification ? ['<meta name="google-site-verification" content="' + e(verification) + '">'] : []),
    '<script type="application/ld+json" id="savitri-structured-data">' + jsonScript(structuredData(seo, path)) + "</script>",
  ].join("\n");
}
export function bodyHtml(seo, path) {
  const e = escapeHtml;
  return '<main class="seo-fallback"><h1>' + e(seo.heading) + "</h1><p>" + e(seo.description) + "</p>" +
    (path === "/" ? "<p>Technology Without Barriers.</p><nav aria-label=\"Savitri ecosystem\"><ul>" +
      brandAreas.map((a) => '<li><a href="' + e(a.path) + '">' + e(a.name) + "</a> — " + e(a.description) + "</li>").join("") + "</ul></nav>" : "") + "</main>";
}
export function renderHtml(template, seo, path, verification) {
  return template.replace(/<!-- SEO_HEAD_START -->[\s\S]*?<!-- SEO_HEAD_END -->/, "<!-- SEO_HEAD_START -->\n" + headHtml(seo, path, verification) + "\n<!-- SEO_HEAD_END -->")
    .replace(/<!-- SEO_BODY_START -->[\s\S]*?<!-- SEO_BODY_END -->/, "<!-- SEO_BODY_START -->" + bodyHtml(seo, path) + "<!-- SEO_BODY_END -->");
}
export function sitemapXml(paths, site) {
  const origin = new URL(site).origin;
  return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
    [...new Set(paths)].filter((p) => /^\/(?!\/)[^?#]*$/.test(p)).map((p) => "<url><loc>" + escapeHtml(origin + p) + "</loc></url>").join("") + "</urlset>";
}
