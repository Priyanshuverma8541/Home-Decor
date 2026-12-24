import { BRAND, routeSeo, normalizeSite, brandAreas } from "./catalog.js";

const trim = (v, n = 180) => String(v || "").replace(/\s+/g, " ").trim().slice(0, n);
const safeUrl = (v, fallback) => {
  if (!v) return fallback;
  try { const u = new URL(v, fallback); return ["https:", "http:"].includes(u.protocol) ? u.href : fallback; }
  catch { return fallback; }
};
export function managedSeo(seo, settings = {}) {
  return { ...seo, title:trim(settings.title, 100) || seo.title, description:trim(settings.description) || seo.description,
    image:safeUrl(settings.image || settings.ogImage, seo.image),
    ogTitle:trim(settings.ogTitle, 100) || undefined, ogDescription:trim(settings.ogDescription) || undefined,
    canonical:safeUrl(settings.canonicalUrl, seo.canonical), robots:settings.robots || seo.robots };
}
export function structuredData(seo, path) {
  const origin = new URL(seo.canonical).origin;
  const graph = [{ "@type":"WebPage", "@id":seo.canonical + "#page", url:seo.canonical, name:seo.title, description:seo.description }];
  if (path === "/") {
    graph.push({ "@type":"Organization", "@id":origin + "/#organization", name:BRAND, url:origin + "/", slogan:"Technology Without Barriers." });
    graph.push({ "@type":"WebSite", "@id":origin + "/#website", name:BRAND, url:origin + "/", publisher:{ "@id":origin + "/#organization" } });
  }
  if (seo.product) graph.push({ "@type":"Product", name:seo.product.name, description:seo.description, image:seo.image,
    ...(Number(seo.product.price) > 0 ? { offers:{ "@type":"Offer", priceCurrency:"INR", price:Number(seo.product.price), url:seo.canonical,
      ...(typeof seo.product.stock === "number" ? { availability:"https://schema.org/" + (seo.product.stock > 0 ? "InStock" : "OutOfStock") } : {}) } } : {}) });
  return { "@context":"https://schema.org", "@graph":graph };
}
export async function resolveSeo(path, site, apiBase, fetcher = fetch) {
  const seo = routeSeo(path, site);
  const clean = String(path).split(/[?#]/)[0].replace(/\/+$/, "") || "/";
  const base = String(apiBase || "").replace(/\/+$/, "").replace(/\/api$/, "");
  if (!base) return { seo, status:200 };
  let endpoint = "";
  const product = clean.match(/^\/product\/([a-f0-9]{24})$/i);
  const page = clean.match(/^\/p\/([a-z0-9-]+)$/);
  const career = clean.match(/^\/careers\/([a-z0-9-]+)$/);
  const listing = clean.match(/^\/marketplace\/listing\/([a-f0-9]{24})$/i);
  const module = (seo.heading === "Page" || seo.heading === "Platform Tool") && clean.match(/^\/([a-z0-9-]+)\/([a-z0-9-]+)$/);
  if (product) endpoint = "/api/products/" + product[1];
  else if (page) endpoint = "/api/pages/" + page[1];
  else if (career) endpoint = "/api/business-crm/public/sites/" + career[1];
  else if (listing) endpoint = "/api/seo/listing/" + listing[1];
  else if (module) endpoint = "/api/modules/resolve/" + module[1] + "/" + module[2];
  else if (clean.startsWith("/product/") || clean.startsWith("/p/") || clean.startsWith("/careers/")) return { seo:{ ...seo, robots:"noindex,nofollow" }, status:404 };
  if (!endpoint) return { seo, status:200 };
  try {
    const response = await fetcher(base + endpoint, { signal:AbortSignal.timeout(5000) });
    if (module && [401, 403].includes(response.status)) return { seo:{ ...seo, heading:"Platform Tool", robots:"noindex,nofollow" }, status:200 };
    if (response.status === 404) return { seo:{ ...seo, robots:"noindex,nofollow" }, status:404 };
    if (!response.ok) return { seo, status:503 };
    const data = await response.json();
    if (product && data.product && data.product.isActive !== false) {
      const p = data.product;
      return { status:200, seo:{ ...seo, heading:p.name, title:trim(p.name, 65) + " | Savitri Livings", description:trim(p.description) || seo.description,
        image:safeUrl(p.images?.[0], seo.image), product:{ name:p.name, price:p.salePrice || p.price, stock:p.stock } } };
    }
    if (page && data.page) {
      const p = data.page, s = p.seo || {};
      return { status:200, seo:{ ...seo, heading:p.name, title:s.title || p.name + " | Savitri Livings", description:s.description || p.description || seo.description,
        image:safeUrl(s.ogImage, seo.image), canonical:s.canonicalUrl ? safeUrl(s.canonicalUrl, seo.canonical) : seo.canonical, robots:s.robots || seo.robots } };
    }
    if (career && data.site) return { status:200, seo:{ ...seo, heading:data.site.title, title:trim(data.site.title, 65) + " | Savitri Livings", description:trim(data.site.description) || seo.description } };
    if (listing && data.listing) return { status:200, seo:{ ...seo, heading:data.listing.title,
      title:trim(data.listing.title, 65) + " | Savitri Livings", description:trim(data.listing.description) || seo.description,
      image:safeUrl(data.listing.images?.[0], seo.image) } };
    if (module && data.product) return { status:200, seo:{ ...seo, heading:data.product.name,
      title:trim(data.product.name, 65) + " | Savitri Livings", description:trim(data.product.description) || seo.description,
      image:safeUrl(data.product.thumbnailUrl, seo.image), robots:data.product.authenticationRequired || data.product.allowedRoles?.length ? "noindex,nofollow" : "index,follow" } };
    return { seo:{ ...seo, robots:"noindex,nofollow" }, status:404 };
  } catch { return { seo, status:503 }; }
}
export function seoBody(seo, path) {
  return { heading:seo.heading, description:seo.description, links:path === "/" ? brandAreas : [] };
}
