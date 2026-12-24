import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ArrowRight, ExternalLink } from "lucide-react";
import { sitePagesAPI, productAPI, marketplaceAPI, buildHubAPI } from "../../services/api.js";

const allowedExternal = (value) => /^https:\/\//i.test(String(value || ""));
const isInternal = (value) => String(value || "").startsWith("/") && !String(value).startsWith("//");
function linkProps(value, navigate) {
  const url = String(value || "");
  if (isInternal(url)) return { href: url, onClick: (event) => { event.preventDefault(); navigate(url); } };
  if (allowedExternal(url)) return { href: url, target: "_blank", rel: "noopener noreferrer" };
  return { href: "#", onClick: (event) => event.preventDefault() };
}

export function Section({ section }) {
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const content = section.content || {};
  useEffect(() => {
    const sourceType = section.dataSource?.type;
    if (!["products", "listings", "buildhub"].includes(sourceType)) return;
    let live = true;
    const request = sourceType === "products" ? productAPI.getAll({ limit: section.dataSource.limit || 8, ...(section.dataSource.category ? { category: section.dataSource.category } : {}) }) : sourceType === "listings" ? marketplaceAPI.listings({ limit: section.dataSource.limit || 8, ...(section.dataSource.category ? { category: section.dataSource.category } : {}) }) : buildHubAPI.projects({ limit: section.dataSource.limit || 8, ...(section.dataSource.category ? { category: section.dataSource.category } : {}) });
    request.then(({ data }) => { const entries = sourceType === "products" ? data.products : sourceType === "listings" ? data.listings : data.projects; if (live) setProducts((entries || []).map((entry) => ({ name: entry.name || entry.title, images: entry.images || [entry.image || entry.coverImage || entry.thumbnail], description: entry.description || entry.shortDesc, price: entry.price || entry.askingPrice || entry.pricing?.codeOnly, salePrice: entry.salePrice, _id: entry._id, slug: entry.slug, route: sourceType === "listings" ? `/marketplace/listing/${entry._id}` : sourceType === "buildhub" ? "/buildhub" : undefined }))); }).catch(() => live && setProducts([]));
    return () => { live = false; };
  }, [section.dataSource?.type, section.dataSource?.limit, section.dataSource?.category]);
  const items = section.dataSource?.type ? products.map((product) => ({ title: product.name, image: product.images?.[0] || product.image, description: product.description, price: product.salePrice || product.price, to: product.route || `/product/${product._id}` })) : (Array.isArray(content.items) ? content.items : []);
  const style = section.style || {};
  const sectionStyle = { background: style.background || undefined, color: style.color || undefined, borderRadius: `${style.radius ?? 18}px`, padding: `clamp(16px,${Math.max(2, Number(style.padding) || 4)}vw,48px)`, ...(style.maxWidth ? { width: `min(100% - 32px, ${style.maxWidth}px)`, marginLeft: "auto", marginRight: "auto" } : {}), ...(style.alignment ? { textAlign: style.alignment } : {}), ...(style.gap != null ? { "--sl-managed-gap": `${style.gap}px` } : {}), ...(["marginTop", "marginRight", "marginBottom", "marginLeft", "paddingTop", "paddingRight", "paddingBottom", "paddingLeft"].reduce((result, key) => { if (style[key] != null) result[key] = `${style[key]}px`; return result; }, {})), ...(style.minHeight ? { minHeight: `${style.minHeight}px` } : {}), ...(section.type === "promoBanner" && style.blur ? { backdropFilter: `blur(${style.blur}px)` } : {}) };
  const cards = items.map((item, index) => <a key={item.id || `${item.title}-${index}`} className="sl-managed-card" {...linkProps(item.to || item.url, navigate)}><span className="sl-managed-card-image">{item.image && <img src={item.image} loading="lazy" alt={item.imageAlt || item.title || ""}/>}</span><span className="sl-managed-card-copy">{item.badge && <small className="sl-managed-badge">{item.badge}</small>}<strong>{item.title}</strong>{item.description && <small>{item.description}</small>}{item.price != null && <b>₹{Number(item.price).toLocaleString("en-IN")}</b>}{item.ctaText && <i>{item.ctaText} <ArrowRight size={14}/></i>}</span></a>);
  return <section className={`sl-managed-section sl-managed-${section.type}`} data-layout={section.layoutVariant} style={sectionStyle}>
    {content.eyebrow && <span className="sl-managed-eyebrow">{content.eyebrow}</span>}{content.title && <h1>{content.title}</h1>}{content.subtitle && <h2>{content.subtitle}</h2>}{content.description && <p>{content.description}</p>}
    {section.type === "hero" && content.image && <img className="sl-managed-hero-image" src={content.image} alt={content.imageAlt || ""}/>}
    {section.type === "imageBanner" && content.image && <img className="sl-managed-banner-image" src={content.image} alt={content.imageAlt || ""}/>}
    {items.length > 0 && <div className={`sl-managed-items sl-managed-items-${section.type}`} data-layout={section.layoutVariant}>{cards}</div>}
    {(content.ctaText || content.buttonText) && <a className="sl-managed-cta" {...linkProps(content.ctaUrl || content.to, navigate)}>{content.ctaText || content.buttonText}<ArrowRight size={16}/></a>}
    {section.type === "faq" && Array.isArray(content.questions) && <div className="sl-managed-faq">{content.questions.map((item, index) => <details key={index}><summary>{item.title || item.question}</summary><p>{item.description || item.answer}</p></details>)}</div>}
  </section>;
}

export default function SitePageCanvas({ children }) {
  const { pathname } = useLocation();
  const [page, setPage] = useState(null);
  useEffect(() => {
    let live = true; setPage(null);
    sitePagesAPI.get(pathname).then(({ data }) => { if (live) setPage(data.page); }).catch(() => { if (live) setPage(null); });
    return () => { live = false; };
  }, [pathname]);
  useEffect(() => {
    const oldTitle = document.title;
    if (page?.seo?.title) document.title = page.seo.title;
    let descriptionMeta = document.querySelector('meta[name="description"]');
    const originalDescription = descriptionMeta?.content;
    const createdDescription = !descriptionMeta && Boolean(page?.seo?.description);
    if (page?.seo?.description) { if (!descriptionMeta) { descriptionMeta = document.createElement("meta"); descriptionMeta.name = "description"; document.head.appendChild(descriptionMeta); } descriptionMeta.content = page.seo.description; }
    let ogImage = document.querySelector('meta[property="og:image"]');
    const originalOgImage = ogImage?.content;
    const createdOgImage = !ogImage && Boolean(page?.seo?.image);
    if (page?.seo?.image) { if (!ogImage) { ogImage = document.createElement("meta"); ogImage.setAttribute("property", "og:image"); document.head.appendChild(ogImage); } ogImage.content = page.seo.image; }
    const root = document.documentElement;
    if (page?.theme?.preset) root.dataset.slPageTheme = page.theme.preset;
    if (page?.theme?.primary) root.style.setProperty("--sl-page-primary", page.theme.primary);
    if (page?.theme?.accent) root.style.setProperty("--sl-page-accent", page.theme.accent);
    if (page?.theme?.background) root.style.setProperty("--sl-page-background", page.theme.background);
    if (page?.theme?.surface) root.style.setProperty("--sl-page-surface", page.theme.surface);
    if (page?.theme?.text) root.style.setProperty("--sl-page-text", page.theme.text);
    if (page?.theme?.font) root.style.setProperty("--sl-page-font", page.theme.font);
    if (page?.theme?.radius != null) root.style.setProperty("--sl-page-radius", `${Math.max(0, Math.min(48, Number(page.theme.radius) || 0))}px`);
    return () => { document.title = oldTitle; if (createdDescription) descriptionMeta?.remove(); else if (descriptionMeta && originalDescription != null) descriptionMeta.content = originalDescription; if (createdOgImage) ogImage?.remove(); else if (ogImage && originalOgImage != null) ogImage.content = originalOgImage; delete root.dataset.slPageTheme; ["--sl-page-primary", "--sl-page-accent", "--sl-page-background", "--sl-page-surface", "--sl-page-text", "--sl-page-font", "--sl-page-radius"].forEach((key) => root.style.removeProperty(key)); };
  }, [page]);
  if (!page || page.status !== "published") return children;
  const now = Date.now();
  const sections = [...(page.sections || [])].filter((section) => section.visible !== false && (!section.schedule?.startAt || new Date(section.schedule.startAt).getTime() <= now) && (!section.schedule?.endAt || new Date(section.schedule.endAt).getTime() >= now)).sort((a,b) => a.order - b.order).map((section) => <Section key={section.id} section={section}/>);
  // Empty or fully scheduled replacement content must never blank a real app page.
  if (page.mode === "replace" && sections.length > 0) return <div className="sl-managed-page">{sections}</div>;
  return <>{page.mode === "prepend" && sections}{children}{page.mode === "append" && sections}</>;
}
