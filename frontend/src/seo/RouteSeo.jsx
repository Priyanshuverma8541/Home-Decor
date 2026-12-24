import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { normalizeSite, routeSeo } from "./catalog.js";
import { managedSeo, resolveSeo, structuredData } from "./resolve.js";
import { API_BASE_URL } from "../services/api.js";

const site = normalizeSite(import.meta.env.VITE_SITE_URL);
function setMeta(key, value, property = false) {
  const attr = property ? "property" : "name";
  let tag = document.head.querySelector('meta[' + attr + '="' + key + '"]');
  if (!tag) { tag = document.createElement("meta"); tag.setAttribute(attr, key); document.head.appendChild(tag); }
  tag.content = value || "";
}
function apply(seo, path) {
  document.title = seo.title;
  setMeta("description", seo.description); setMeta("robots", seo.robots);
  for (const [key, value] of Object.entries({ "og:type":seo.product ? "product" : "website", "og:site_name":"Savitri Livings",
    "og:title":seo.ogTitle || seo.title, "og:description":seo.ogDescription || seo.description, "og:url":seo.canonical, "og:image":seo.image })) setMeta(key, value, true);
  setMeta("twitter:card", "summary_large_image"); setMeta("twitter:title", seo.title); setMeta("twitter:description", seo.description);
  let canonical = document.head.querySelector('link[rel="canonical"]');
  if (!canonical) { canonical = document.createElement("link"); canonical.rel = "canonical"; document.head.appendChild(canonical); }
  canonical.href = seo.canonical;
  let script = document.getElementById("savitri-structured-data");
  if (!script) { script = document.createElement("script"); script.id = "savitri-structured-data"; script.type = "application/ld+json"; document.head.appendChild(script); }
  script.textContent = JSON.stringify(structuredData(seo, path));
}
export default function RouteSeo() {
  const { pathname } = useLocation();
  const current = useRef({ path:"", seo:null, overrides:{} });
  const refresh = () => {
    const { path, seo, overrides } = current.current;
    if (!seo) return;
    const route = overrides.route ? managedSeo(seo, overrides.route) : seo;
    apply(overrides.cms ? managedSeo(route, overrides.cms) : route, path);
  };
  useEffect(() => {
    let active = true;
    current.current = { path:pathname, seo:routeSeo(pathname, site), overrides:{} };
    apply(current.current.seo, pathname);
    resolveSeo(pathname, site, API_BASE_URL).then(({ seo }) => {
      if (!active) return;
      current.current.seo = seo;
      refresh();
    });
    return () => { active = false; };
  }, [pathname]);
  useEffect(() => {
    const onOverride = (event) => {
      const { path, seo, source = "cms" } = event.detail || {};
      if (current.current.path !== path) return;
      current.current.overrides[source] = seo || null;
      refresh();
    };
    window.addEventListener("savitri:seo", onOverride);
    return () => window.removeEventListener("savitri:seo", onOverride);
  }, []);
  return null;
}
