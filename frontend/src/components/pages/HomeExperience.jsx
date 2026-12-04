import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, BriefcaseBusiness, ChevronLeft, ChevronRight, Compass, Gamepad2, Gem, Gift, Home, Search, Shirt, Sparkles, Store } from "lucide-react";
import ExperienceSwitcher from "../layout/ExperienceSwitcher.jsx";
import { useCity } from "../../context/CityContext.jsx";
import { productAPI } from "../../services/api.js";
import { getProductImage } from "../../utils/productImage.js";
import { useSiteConfig } from "../../context/SiteConfigContext.jsx";
import PublishedModules from "./PublishedModules.jsx";
import "./HomeExperience.css";

const photo = (id, width = 900) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${width}&q=82`;
const fallbackPhotos = {
  jewellery: photo("photo-1535632066927-ab7c9ab60908", 700),
  fashion: photo("photo-1485230895905-ec40ba36b9bc", 700),
  decor: photo("photo-1616486338812-3dadae4b4ace", 700),
  gifts: photo("photo-1513201099705-a9746e1e201f", 700),
  home: photo("photo-1600607687939-ce8a6c25118c", 1600),
  rental: photo("photo-1600585154340-be6161a56a0c", 1000),
  property: photo("photo-1564013799919-ab600027ffc6", 1000),
  careers: photo("photo-1521737711867-e3b97375f902", 1200),
};

const collections = [
  { title: "Jewellery", description: "Pieces for everyday and celebration", Icon: Gem, match: /jewel|ring|necklace|earring|bridal/i, search: "jewellery", fallback: fallbackPhotos.jewellery },
  { title: "Fashion", description: "Style for all your moments", Icon: Shirt, match: /fashion|clothing|apparel|wear/i, search: "fashion", fallback: fallbackPhotos.fashion },
  { title: "Home décor", description: "Make every corner feel like home", Icon: Home, match: /decor|home|living|furnish/i, search: "home decor", fallback: fallbackPhotos.decor },
  { title: "Gifts", description: "Thoughtful finds for someone special", Icon: Gift, match: /gift|occasion/i, search: "gift", fallback: fallbackPhotos.gifts },
  { title: "Rent a home", description: "Tell us what you need in Kolkata", Icon: Home, to: "/living?intent=rent", image: fallbackPhotos.rental },
  { title: "Buy a property", description: "Explore homes and share your brief", Icon: Store, to: "/living?intent=buy", image: fallbackPhotos.property },
  { title: "Career Growth", description: "Explore Kolkata companies, skills & roles", Icon: BriefcaseBusiness, to: "/career-growth", image: fallbackPhotos.careers },
];

const homeSlides = [
  { title: "A home that feels like yours", copy: "Explore Kolkata rentals and properties for sale, or tell us what you’re looking for.", label: "Explore Living", image: fallbackPhotos.home, to: "/living", theme: "living" },
  { title: "Thoughtful finds for everyday life", copy: "Discover jewellery, fashion, home décor and gifts from Savitri Livings.", label: "Explore the collection", image: fallbackPhotos.jewellery, to: "/shop", theme: "collection" },
  { title: "Build your next chapter", copy: "Explore Kolkata employers, startup profiles, and published roles in one open career network.", label: "Explore Career Growth", image: fallbackPhotos.careers, to: "/career-growth", theme: "careers" },
  { title: "A quick break. One cheeky machar.", copy: "Take aim, release and see how many mosquitoes you can swat in Savitri Arcade.", label: "Play Hit Machar", image: photo("photo-1493711662062-fa541adb3fc8", 1400), to: "/games/hit-machar", theme: "games" },
];

const divisions = [
  { title: "Savitri Livings", subtitle: "Shop lifestyle and living", image: fallbackPhotos.jewellery, to: "/shop", Icon: Gem },
  { title: "Living · Kolkata", subtitle: "Rent and buy property enquiries", image: fallbackPhotos.home, to: "/living", Icon: Home },
  { title: "Thikana", subtitle: "Discover local listings and sellers", image: photo("photo-1519501025264-65ba15a82390", 900), to: "/marketplace", Icon: Compass },
  { title: "Growth Livings", subtitle: "Build your professional identity", image: fallbackPhotos.careers, to: "/growth-livings", Icon: Sparkles },
  { title: "Savitri Arcade", subtitle: "Play Hit Machar and memory match", image: photo("photo-1493711662062-fa541adb3fc8", 900), to: "/games", Icon: Gamepad2 },
];

export default function HomeExperience() {
  const navigate = useNavigate();
  const { city } = useCity();
  const siteConfig = useSiteConfig();
  const home = { eyebrow: "SAVITRI LIVINGS · LIFESTYLE · LIVING · MORE", title: "Everyday living,\nthoughtfully brought together.", description: "Discover the things you love, find your next home in Kolkata and explore new opportunities.", primaryLabel: "Explore Savitri Livings", primaryUrl: "/mall", secondaryLabel: "Find a home", secondaryUrl: "/living", ...(siteConfig.homepage || {}) };
  const homeSections = Array.isArray(home.sections) ? home.sections : [];
  const sectionOn = (key) => homeSections.find((item) => item.key === key)?.enabled !== false;
  const [products, setProducts] = useState([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [activeSlide, setActiveSlide] = useState(0);
  const [carouselPaused, setCarouselPaused] = useState(false);
  const touchStart = useRef(null);

  useEffect(() => {
    let active = true;
    productAPI.getAll({ limit: 60 }).then(({ data }) => { if (active) setProducts(data.products || []); }).catch(() => { if (active) setProducts([]); }).finally(() => { if (active) setProductsLoading(false); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (carouselPaused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;
    const timer = window.setInterval(() => { if (document.visibilityState === "visible") setActiveSlide((current) => (current + 1) % homeSlides.length); }, 6200);
    return () => window.clearInterval(timer);
  }, [carouselPaused]);

  const collectionCards = useMemo(() => collections.map((item) => {
    const product = item.match ? products.find((candidate) => item.match.test(`${candidate.name} ${candidate.category} ${candidate.description || ""}`) && (candidate.stock == null || candidate.stock > 0)) : null;
    return { ...item, image: item.image || (product ? getProductImage(product) : item.fallback), to: item.to || `/shop?search=${encodeURIComponent(item.search)}` };
  }), [products]);
  const picks = useMemo(() => products.filter((item) => (item.stock == null || item.stock > 0) && getProductImage(item)).slice(0, 8), [products]);
  const slide = homeSlides[activeSlide];
  const changeSlide = (offset) => setActiveSlide((current) => (current + offset + homeSlides.length) % homeSlides.length);
  const submitSearch = (event) => { event.preventDefault(); navigate(query.trim() ? `/shop?search=${encodeURIComponent(query.trim())}` : "/shop"); };

  return <main className="sl-homepage sl-home-v2">
    <form className="sl-home-search" role="search" onSubmit={submitSearch}>
      <Search size={20} aria-hidden="true"/><input aria-label="Search Savitri Livings" placeholder="Search jewellery, fashion, home décor and more" value={query} onChange={(event) => setQuery(event.target.value)}/><button type="submit" aria-label="Search"><ArrowRight size={19}/></button>
    </form>

    <ExperienceSwitcher homepage />

    <section className="sl-v2-hero" aria-labelledby="sl-v2-hero-title">
      <img src={home.heroImage || fallbackPhotos.home} alt="Bright, welcoming contemporary home interior" fetchPriority="high"/>
      <div className="sl-v2-hero-shade"/>
      <div className="sl-v2-hero-copy"><span className="sl-v2-eyebrow">{home.eyebrow}</span><h1 id="sl-v2-hero-title">{(home.title || "").split("\n").map((line, index) => <span key={line}>{index > 0 && <br/>}{index === 1 ? <em>{line}</em> : line}</span>)}</h1><p>{home.description}</p><div><button type="button" className="sl-v2-button sl-v2-button-gold" onClick={() => navigate(home.primaryUrl || "/mall")}>{home.primaryLabel || "Explore Savitri Livings"} <ArrowRight size={16}/></button><button type="button" className="sl-v2-button sl-v2-button-light" onClick={() => navigate(home.secondaryUrl || "/living")}>{home.secondaryLabel || "Find a home"} <Home size={15}/></button></div></div>
      <span className="sl-v2-hero-note"><Home size={15}/> Shop · discover · find your place</span>
    </section>

    {sectionOn("arcade") && <section className="sl-home-game-spotlight" aria-label="Featured game: Hit Machar">
      <div className="sl-home-game-copy"><span><Gamepad2 size={15}/> SAVITRI ARCADE · NEW</span><h2>{homeSections.find((item) => item.key === "arcade")?.title || "Hit Machar!"}</h2><p>{homeSections.find((item) => item.key === "arcade")?.description || "100 hits earn 1 SL Point."}</p><button type="button" onClick={() => navigate("/games/hit-machar")}>Play now <ArrowRight size={16}/></button></div>
      <div className="sl-home-game-art" aria-hidden="true"><i>🦟</i><b>✋</b><span>100 <small>KILLS</small></span></div>
    </section>}

    {sectionOn("categories") && <section className="sl-v2-section sl-v2-categories" aria-labelledby="sl-v2-categories-title">
      <div className="sl-v2-heading"><div><span className="sl-v2-eyebrow sl-v2-eyebrow-brown">FIND WHAT YOU NEED</span><h2 id="sl-v2-categories-title">{homeSections.find((item) => item.key === "categories")?.title || "Explore our services"}</h2><p>{homeSections.find((item) => item.key === "categories")?.description || "Browse collections, homes and opportunities in one place."}</p></div><button className="sl-v2-text-link" type="button" onClick={() => navigate("/shop")}>View all <ArrowRight size={15}/></button></div>
      <div className="sl-v2-category-grid">{collectionCards.map(({ title, description, Icon, image, to }) => <button className="sl-v2-category-card" key={title} type="button" onClick={() => navigate(to)}><span className="sl-v2-category-photo"><img src={image} alt="" loading="lazy"/><span><Icon size={17}/></span></span><strong>{title}</strong><small>{description}</small><i>Explore <ArrowRight size={13}/></i></button>)}</div>
    </section>}

    {sectionOn("popular") && <section className="sl-v2-section sl-v2-popular" aria-labelledby="sl-v2-popular-title">
      <div className="sl-v2-heading"><div><span className="sl-v2-eyebrow sl-v2-eyebrow-brown">POPULAR RIGHT NOW</span><h2 id="sl-v2-popular-title">{homeSections.find((item) => item.key === "popular")?.title || "A few good places to start"}</h2></div><button className="sl-v2-text-link" type="button" onClick={() => navigate("/shop")}>Shop all <ArrowRight size={15}/></button></div>
      <div className="sl-v2-product-rail">{productsLoading ? [0,1,2,3].map((item) => <div className="sl-v2-product-skeleton" key={item}/>) : picks.length ? picks.map((product) => <button className="sl-v2-product-card" key={product._id} type="button" onClick={() => navigate(`/product/${product._id}`)}><span><img src={getProductImage(product)} alt={product.name} loading="lazy"/></span><small>{product.category || "Savitri collection"}</small><strong>{product.name}</strong><b>₹{Number(product.salePrice || product.price || 0).toLocaleString("en-IN")}</b></button>) : <div className="sl-v2-empty-products">New pieces are being added to the collection. <button type="button" onClick={() => navigate("/shop")}>Visit the shop</button></div>}</div>
    </section>}

    {sectionOn("personal") && <section className="sl-v2-personal" aria-label="Experiences around your selected city"><div><span className="sl-v2-eyebrow">YOUR SAVITRI LIVINGS EXPERIENCE</span><h2>What would make life easier in <em>{city || "your city"}</em>?</h2><p>Find local discoveries, explore property options in Kolkata or tell us what you’re looking for.</p><div><button type="button" onClick={() => navigate("/explorer")}>Explore your city <Compass size={15}/></button><button type="button" onClick={() => navigate("/living")}>Explore Living <ArrowRight size={15}/></button></div></div><img src={photo("photo-1600607687939-ce8a6c25118c", 1100)} alt="Sunlit home interior with warm natural materials" loading="lazy"/></section>}

    <section className="sl-v2-carousel-section" aria-label="Featured Savitri Livings experiences" onMouseEnter={() => setCarouselPaused(true)} onMouseLeave={() => setCarouselPaused(false)} onFocusCapture={() => setCarouselPaused(true)} onBlurCapture={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setCarouselPaused(false); }} onTouchStart={(event) => { touchStart.current = event.changedTouches[0]?.clientX ?? null; }} onTouchEnd={(event) => { if (touchStart.current == null) return; const delta = event.changedTouches[0].clientX - touchStart.current; if (Math.abs(delta) > 44) changeSlide(delta < 0 ? 1 : -1); touchStart.current = null; }}>
      <div className={`sl-v2-carousel-card sl-v2-carousel-${slide.theme}`} key={slide.title}><img src={slide.image} alt="" loading={activeSlide ? "lazy" : "eager"}/><div className="sl-v2-carousel-shade"/><div className="sl-v2-carousel-copy"><span className="sl-v2-eyebrow">SAVITRI LIVINGS · FEATURED</span><h2>{slide.title}</h2><p>{slide.copy}</p><button type="button" onClick={() => navigate(slide.to)}>{slide.label}<ArrowRight size={15}/></button></div><div className="sl-v2-carousel-controls"><button type="button" aria-label="Previous feature" onClick={() => changeSlide(-1)}><ChevronLeft size={18}/></button><span>{String(activeSlide + 1).padStart(2, "0")} / {String(homeSlides.length).padStart(2, "0")}</span><button type="button" aria-label="Next feature" onClick={() => changeSlide(1)}><ChevronRight size={18}/></button></div></div>
      <div className="sl-v2-carousel-dots" role="group" aria-label="Choose featured experience">{homeSlides.map((item, index) => <button key={item.title} type="button" className={index === activeSlide ? "active" : ""} aria-label={`Show ${item.title}`} aria-current={index === activeSlide ? "true" : undefined} onClick={() => setActiveSlide(index)}/>)}</div>
    </section>

    <section className="sl-v2-section sl-v2-divisions" aria-labelledby="sl-v2-divisions-title"><div className="sl-v2-heading"><div><span className="sl-v2-eyebrow sl-v2-eyebrow-brown">ONE CONNECTED WORLD</span><h2 id="sl-v2-divisions-title">More to discover across Savitri</h2><p>Move between the experiences that make up Savitri Livings.</p></div><button className="sl-v2-text-link" type="button" onClick={() => navigate("/ecosystem")}>Our ecosystem <ArrowRight size={15}/></button></div><div className="sl-v2-division-grid">{divisions.map(({ title, subtitle, image, to, Icon }) => <button key={title} className="sl-v2-division-card" type="button" onClick={() => navigate(to)}><img src={image} alt="" loading="lazy"/><span><Icon size={16}/>{title}</span><small>{subtitle}</small></button>)}</div></section>

    <section className="sl-v2-brands" aria-labelledby="sl-v2-brands-title"><div className="sl-v2-heading"><div><span className="sl-v2-eyebrow sl-v2-eyebrow-brown">OUR BRANDS & EXPERIENCES</span><h2 id="sl-v2-brands-title">Different worlds, one Savitri</h2></div></div><div className="sl-v2-brand-list"><button type="button" onClick={() => navigate("/shop")}><span className="sl-v2-brand-mark">SL</span><strong>Savitri Livings</strong><small>Shop · lifestyle · living</small></button><a href="https://savitri-kolkata.vercel.app/" target="_blank" rel="noreferrer"><span className="sl-v2-brand-mark">SK</span><strong>Savitri Kolkata</strong><small>Explore the city store</small></a><button type="button" onClick={() => navigate("/savitri-savinexa")}><span className="sl-v2-brand-mark">SX</span><strong>Savinexa</strong><small>Talent & opportunities</small></button><button type="button" onClick={() => navigate("/ecosystem")}><span className="sl-v2-brand-mark">GB</span><strong>GangaBhog</strong><small>Discover our connected brands</small></button></div></section>

    <section className="sl-v2-careers"><img src={fallbackPhotos.careers} alt="Colleagues working together" loading="lazy"/><div><span className="sl-v2-eyebrow">CAREER GROWTH · OPEN TO EVERYONE</span><h2>Find your next connection.<br/><em>Build something meaningful.</em></h2><p>Explore Kolkata startups and employers, discover SaviNexa roles, and prepare for your next opportunity with LivingsAI.</p><button type="button" onClick={() => navigate("/career-growth")}>Explore Career Growth <ArrowRight size={16}/></button></div></section>

    <PublishedModules placement="homepage" title="Discover more from Savitri Livings"/>
  </main>;
}
