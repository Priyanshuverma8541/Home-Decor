import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Bot, Sparkles, Search, Home, Gamepad2 } from "lucide-react";
import ExperienceSwitcher from "../layout/ExperienceSwitcher.jsx";
import { useCity } from "../../context/CityContext.jsx";
import { productAPI, livingsAIAPI } from "../../services/api.js";
import { getProductImage } from "../../utils/productImage.js";
import { useSiteConfig } from "../../context/SiteConfigContext.jsx";
import "./HomeExperience.css";

const placeholderGroups = [
  { title: "Shop lifestyle & fashion", items: [{ title: "Jewellery", description: "Everyday & occasion", image: "/brand/campaign/jewellery.webp", to: "/shop" }, { title: "Fashion", description: "Style for every day", image: "/brand/campaign/growth-livings.webp", to: "/shop?search=fashion" }, { title: "Home décor", description: "Make room feel like home", image: "/brand/home.png", to: "/shop?search=home" }, { title: "Gifts", description: "Thoughtful little finds", image: "/brand/campaign/sl-business.webp", to: "/shop?search=gifts" }] },
  { title: "Find your place", items: [{ title: "Rent a home", description: "Tell us what you need", image: "/brand/home.png", to: "/living?intent=rent" }, { title: "Buy a property", description: "Explore homes for sale", image: "/brand/mall-hero.webp", to: "/living?intent=buy" }, { title: "Local listings", description: "Explore Kolkata", image: "/brand/campaign/thikana.webp", to: "/marketplace" }, { title: "SL Explorer", description: "Discover your city", image: "/brand/campaign/thikana.webp", to: "/explorer" }] },
  { title: "Grow & learn", items: [{ title: "Career Growth", description: "Roles & employers", image: "/brand/campaign/growth-livings.webp", to: "/career-growth" }, { title: "SaviNexa jobs", description: "Find a real opening", image: "/brand/campaign/gangabhog-savinexa.webp", to: "/savitri-savinexa" }, { title: "SkillUp", description: "Learn & create", image: "/brand/campaign/portfolio-ai.webp", to: "/skillup" }, { title: "BuildHub", description: "Build something", image: "/brand/campaign/buildhub.webp", to: "/buildhub" }] },
  { title: "Play & discover", items: [{ title: "Games", description: "Play & unwind", image: "/brand/campaign/toolhub.webp", to: "/games" }, { title: "Reels", description: "Watch short videos", image: "/brand/mall-hero-ecosystem.webp", to: "/reels" }, { title: "Automation", description: "Agents & integrations", image: "/brand/campaign/toolhub.webp", to: "/automation" }, { title: "Digital tools", description: "Create and explore", image: "/brand/campaign/website-builder.webp", to: "/development" }] },
];
const defaultSections = [
  { key: "livings-ai", title: "Ask LivingsAI anything", eyebrow: "YOUR SAVITRI GUIDE", description: "Search the whole Savitri Livings experience with one helpful AI assistant.", enabled: true, order: 0, settings: { placeholder: "Ask about shopping, homes, careers, games, or anything else…", buttonLabel: "Ask LivingsAI" } },
  { key: "categories", title: "Explore Savitri", eyebrow: "FIND YOUR NEXT THING", description: "Choose a world to explore, with helpful shortcuts inside each one.", enabled: true, order: 1, settings: { groups: placeholderGroups } },
  { key: "digital-products", title: "Digital products & tools", eyebrow: "MADE TO HELP YOU MOVE FORWARD", description: "Useful digital experiences from across Savitri Livings.", enabled: true, order: 2, settings: { items: [{ title: "BuildHub", description: "Launch a project with a focused build team.", image: "/brand/campaign/buildhub.webp", to: "/buildhub" }, { title: "Website Builder", description: "Design and publish your own pages.", image: "/brand/campaign/website-builder.webp", to: "/portfolio-builder" }, { title: "LivingsAI", description: "Get answers and explore the platform.", image: "/brand/campaign/portfolio-ai.webp", to: "/livings-ai" }, { title: "SkillUp", description: "Learn practical skills and share your work.", image: "/brand/campaign/growth-livings.webp", to: "/skillup" }] } },
  { key: "popular", title: "Popular right now", eyebrow: "POPULAR IN THE SHOP", description: "A few customer favourites to get you started.", enabled: true, order: 3, settings: {} },
  { key: "popular-2", title: "Popular across Savitri", eyebrow: "MORE TO EXPLORE", description: "Popular places to go next across the platform.", enabled: true, order: 4, settings: { items: [{ title: "Explore Kolkata", description: "Local discoveries and places", image: "/brand/campaign/thikana.webp", to: "/explorer" }, { title: "Find a home", description: "Rent and sale enquiries", image: "/brand/home.png", to: "/living" }, { title: "Career Growth", description: "Companies and open roles", image: "/brand/campaign/growth-livings.webp", to: "/career-growth" }, { title: "Savitri Arcade", description: "Play the latest games", image: "/brand/campaign/toolhub.webp", to: "/games" }] } },
  { key: "arcade", title: "Hit Machar!", eyebrow: "SAVITRI ARCADE · NEW", description: "100 hits earn 1 SL Point. Take aim and see how long you can survive.", enabled: true, order: 5, settings: { buttonLabel: "Play now", buttonUrl: "/games/hit-machar", image: "/brand/campaign/toolhub.webp" } },
  { key: "personal", title: "What would make life easier in {city}?", eyebrow: "YOUR SAVITRI LIVINGS EXPERIENCE", description: "Find local discoveries, explore property options in Kolkata or tell us what you’re looking for.", enabled: true, order: 6, settings: { primaryLabel: "Explore your city", primaryUrl: "/explorer", secondaryLabel: "Explore Living", secondaryUrl: "/living", image: "/brand/home.png" } },
  { key: "hero", title: "Everyday living,\nthoughtfully brought together.", eyebrow: "SAVITRI LIVINGS · LIFESTYLE · LIVING · MORE", description: "Discover the things you love, find your next home in Kolkata and explore new opportunities.", enabled: true, order: 7, settings: { image: "/brand/home.png", primaryLabel: "Explore Savitri Livings", primaryUrl: "/mall", secondaryLabel: "Find a home", secondaryUrl: "/living" } },
];

function SectionHeading({ section, children }) {
  return <div className="sl-v2-heading"><div>{section.eyebrow && <span className="sl-home-section-eyebrow">{section.eyebrow}</span>}<h2>{section.title}</h2>{section.description && <p>{section.description}</p>}</div>{children}</div>;
}

export default function HomeExperience() {
  const navigate = useNavigate();
  const { city } = useCity();
  const siteConfig = useSiteConfig();
  const home = { eyebrow: "SAVITRI LIVINGS · LIFESTYLE · LIVING · MORE", title: "Everyday living,\nthoughtfully brought together.", description: "Discover the things you love, find your next home in Kolkata and explore new opportunities.", primaryLabel: "Explore Savitri Livings", primaryUrl: "/mall", secondaryLabel: "Find a home", secondaryUrl: "/living", ...(siteConfig.homepage || {}) };
  const sections = (Array.isArray(home.sections) && home.sections.length ? home.sections : defaultSections).filter((section) => section.enabled !== false).slice().sort((a, b) => a.key === "hero" ? 1 : b.key === "hero" ? -1 : (Number(a.order) || 0) - (Number(b.order) || 0));
  const [products, setProducts] = useState([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [aiQuery, setAiQuery] = useState("");
  const [aiAnswer, setAiAnswer] = useState("");
  const [aiError, setAiError] = useState("");
  const [aiLoading, setAiLoading] = useState(false);

  useEffect(() => {
    let active = true;
    productAPI.getAll({ limit: 60 }).then(({ data }) => { if (active) setProducts(data.products || []); }).catch(() => { if (active) setProducts([]); }).finally(() => { if (active) setProductsLoading(false); });
    return () => { active = false; };
  }, []);

  const picks = useMemo(() => products.filter((item) => (item.stock == null || item.stock > 0) && getProductImage(item)).slice(0, 12), [products]);
  const askAI = async (event, promptOverride) => {
    event?.preventDefault();
    const message = String(promptOverride ?? aiQuery).trim();
    if (!message || aiLoading) return;
    setAiQuery(message); setAiError(""); setAiAnswer(""); setAiLoading(true);
    try { const { data } = await livingsAIAPI.chat({ message, history: [], pagePath: "/" }); setAiAnswer(data.answer || "I couldn’t find an answer just yet."); }
    catch (error) { setAiError(error.response?.data?.message || "LivingsAI couldn’t connect right now. Please try again."); }
    finally { setAiLoading(false); }
  };
  const open = (path) => path && navigate(path);
  const renderLinks = (items = [], variant = "") => <div className={`sl-home-link-grid ${variant}`}>{items.map((item, index) => <button type="button" className="sl-home-link-card" key={`${item.title}-${index}`} onClick={() => open(item.to || "/shop")}><span className="sl-home-link-image">{item.image && <img src={item.image} alt="" loading="lazy" />}{item.badge && <small>{item.badge}</small>}</span><strong>{item.title}</strong>{item.description && <small>{item.description}</small>}</button>)}</div>;

  const renderSection = (section) => {
    const settings = section.settings || {};
    const sectionStyle = { ...(settings.background ? { background: settings.background } : {}), ...(settings.textColor ? { color: settings.textColor } : {}) };
    if (section.key === "livings-ai") return <section key={section.key} className="sl-home-ai" style={sectionStyle}><div className="sl-home-ai-glow" /><div className="sl-home-ai-heading"><span className="sl-home-ai-mark"><Sparkles size={20} /></span><div>{section.eyebrow && <small>{section.eyebrow}</small>}<h1>{section.title}</h1><p>{section.description}</p></div></div><form className="sl-home-ai-search" onSubmit={askAI}><Search size={19} /><input value={aiQuery} onChange={(e) => setAiQuery(e.target.value)} placeholder={settings.placeholder || "Ask Savitri Livings anything…"} aria-label="Ask LivingsAI anything" maxLength={1800} /><button type="submit" disabled={!aiQuery.trim() || aiLoading}>{aiLoading ? "Thinking…" : settings.buttonLabel || "Ask LivingsAI"}<ArrowRight size={15} /></button></form>{aiError && <p className="sl-home-ai-feedback is-error" role="alert">{aiError}</p>}{aiAnswer && <div className="sl-home-ai-answer"><Bot size={17} /><p>{aiAnswer}</p><button type="button" onClick={() => navigate("/livings-ai", { state: { from: "/" } })}>Continue with LivingsAI <ArrowRight size={14} /></button></div>}<div className="sl-home-ai-hints"><span>Try asking</span>{(settings.suggestions || ["Find a home in Kolkata", "Show me career opportunities", "What can I do on Savitri Livings?"]).slice(0, 3).map((text) => <button key={text} type="button" onClick={(event) => askAI(event, text)}>{text}</button>)}</div></section>;
    if (section.key === "categories") return <section key={section.key} className="sl-home-section sl-home-categories" style={sectionStyle}><SectionHeading section={section} /><div className="sl-home-category-groups">{(settings.groups?.length ? settings.groups : placeholderGroups).map((group, groupIndex) => <article className="sl-home-category-group" key={`${group.title}-${groupIndex}`}><h3>{group.title}</h3>{renderLinks(group.items || [], "is-category")}</article>)}</div></section>;
    if (section.key === "digital-products" || section.key === "popular-2") return <section key={section.key} className={`sl-home-section ${section.key === "digital-products" ? "sl-home-digital" : "sl-home-popular-links"}`} style={sectionStyle}><SectionHeading section={section}>{section.settings?.ctaLabel && <button className="sl-v2-text-link" type="button" onClick={() => open(settings.ctaUrl || "/development")}>{settings.ctaLabel} <ArrowRight size={15} /></button>}</SectionHeading>{renderLinks(settings.items || [], "is-feature")}</section>;
    if (section.key === "popular") {
      const filtered = settings.productCategory ? picks.filter((item) => String(item.category || "").toLowerCase().includes(String(settings.productCategory).toLowerCase())) : picks;
      return <section key={section.key} className="sl-home-section sl-home-popular-products" style={sectionStyle}><SectionHeading section={section}><button className="sl-v2-text-link" type="button" onClick={() => open(settings.ctaUrl || "/shop")}>{settings.ctaLabel || "Shop all"} <ArrowRight size={15} /></button></SectionHeading><div className="sl-v2-product-rail">{productsLoading ? [0, 1, 2, 3].map((item) => <div className="sl-v2-product-skeleton" key={item} />) : filtered.length ? filtered.map((product) => <button className="sl-v2-product-card" key={product._id} type="button" onClick={() => open(`/product/${product._id}`)}><span><img src={getProductImage(product)} alt={product.name} loading="lazy" /></span><small>{product.category || "Savitri collection"}</small><strong>{product.name}</strong><b>₹{Number(product.salePrice || product.price || 0).toLocaleString("en-IN")}</b></button>) : <div className="sl-v2-empty-products">{settings.emptyMessage || "New products are being added to the collection."} <button type="button" onClick={() => open("/shop")}>Visit the shop</button></div>}</div></section>;
    }
    if (section.key === "arcade") return <section key={section.key} className="sl-home-game-spotlight" style={sectionStyle}><div className="sl-home-game-copy">{section.eyebrow && <span><Gamepad2 size={15} /> {section.eyebrow}</span>}<h2>{section.title}</h2><p>{section.description}</p><button type="button" onClick={() => open(settings.buttonUrl || "/games/hit-machar")}>{settings.buttonLabel || "Play now"} <ArrowRight size={16} /></button></div><div className="sl-home-game-art" aria-hidden="true">{settings.image && <img className="sl-home-game-image" src={settings.image} alt="" loading="lazy" />}<i>🦟</i><b>✋</b><span>100 <small>KILLS</small></span></div></section>;
    if (section.key === "personal") return <section key={section.key} className="sl-home-personal" style={sectionStyle}><div>{section.eyebrow && <span className="sl-home-section-eyebrow">{section.eyebrow}</span>}<h2>{section.title.replace("{city}", city || "your city")}</h2><p>{section.description}</p><div className="sl-home-personal-actions"><button type="button" onClick={() => open(settings.primaryUrl || "/explorer")}>{settings.primaryLabel || "Explore your city"}<ArrowRight size={15} /></button><button type="button" onClick={() => open(settings.secondaryUrl || "/living")}>{settings.secondaryLabel || "Explore Living"}<Home size={15} /></button></div></div>{settings.image && <img src={settings.image} alt="" loading="lazy" />}</section>;
    if (section.key === "hero") return <section key={section.key} className="sl-v2-hero" aria-labelledby="sl-v2-hero-title"><img src={home.heroImage || settings.image || "/brand/home.png"} alt="Welcoming Savitri Livings home experience" loading="lazy" /><div className="sl-v2-hero-shade" /><div className="sl-v2-hero-copy">{home.eyebrow && <span className="sl-v2-eyebrow">{home.eyebrow}</span>}<h2 id="sl-v2-hero-title">{(home.title || section.title).split("\n").map((line, index) => <span key={`${line}-${index}`}>{index > 0 && <br />}{index === 1 ? <em>{line}</em> : line}</span>)}</h2><p>{home.description || section.description}</p><div><button type="button" className="sl-v2-button sl-v2-button-gold" onClick={() => open(home.primaryUrl || settings.primaryUrl || "/mall")}>{home.primaryLabel || settings.primaryLabel || "Explore Savitri Livings"}<ArrowRight size={16} /></button><button type="button" className="sl-v2-button sl-v2-button-light" onClick={() => open(home.secondaryUrl || settings.secondaryUrl || "/living")}>{home.secondaryLabel || settings.secondaryLabel || "Find a home"}<Home size={15} /></button></div></div><span className="sl-v2-hero-note"><Home size={15} /> Shop · discover · find your place</span></section>;
    return null;
  };

  return <main className="sl-homepage sl-home-v2">
    <ExperienceSwitcher homepage />
    <div className="sl-home-ordered-sections">{sections.map(renderSection)}</div>
  </main>;
}
