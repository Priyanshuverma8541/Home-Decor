import test from "node:test";
import assert from "node:assert/strict";
import { routeSeo, normalizeSite, publicRoutes, HOME_TITLE, HOME_HEADING } from "../src/seo/catalog.js";
import { managedSeo, resolveSeo, structuredData } from "../src/seo/resolve.js";
import { renderHtml, sitemapXml, jsonScript } from "../src/seo/render.js";

test("home and public routes have distinct metadata", () => {
  const home = routeSeo("/", "https://example.com/path");
  assert.equal(home.title, HOME_TITLE);
  assert.equal(home.heading, HOME_HEADING);
  assert.equal(home.canonical, "https://example.com/");
  assert.equal(new Set(publicRoutes.map(p => routeSeo(p).title)).size, publicRoutes.length);
  assert.match(routeSeo("/account").robots, /noindex/);
  assert.ok(!publicRoutes.includes("/account"));
  assert.equal(normalizeSite("not a URL"), "https://home-decor-inky.vercel.app");
  assert.ok(structuredData(home, "/")["@graph"].some(x => x["@type"] === "Organization"));
});

test("dynamic product and failures", async () => {
  const path = "/product/0123456789abcdef01234567";
  const result = await resolveSeo(path, "https://example.com", "https://api.example.com", async () => ({
    ok:true, status:200, json:async () => ({ product:{ name:"Sample", price:99, stock:2 } })
  }));
  assert.equal(result.seo.heading, "Sample");
  assert.ok(structuredData(result.seo, path)["@graph"].some(x => x["@type"] === "Product"));
  const failure = await resolveSeo(path, "https://example.com", "https://api.example.com", async () => { throw Error(); });
  assert.equal(failure.status, 503);
});

test("metadata rendering escapes content and supports CMS overrides", () => {
  const seo = managedSeo(routeSeo("/about"), { title:"A < B", description:"</script>" });
  const html = renderHtml("<!-- SEO_HEAD_START --><!-- SEO_HEAD_END --><!-- SEO_BODY_START --><!-- SEO_BODY_END -->", seo, "/about", "verify");
  assert.match(html, /A &lt; B/);
  assert.ok(!jsonScript({ text:"</script>" }).includes("</script>"));
  assert.match(sitemapXml(["/about", "/about", "//bad", "/a?b"], "https://example.com"), /https:\/\/example.com\/about/);
});
