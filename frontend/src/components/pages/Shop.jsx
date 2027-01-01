import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, ChevronRight, MapPin, Search, Store, Tag, UploadCloud, X } from "lucide-react";
import toast from "react-hot-toast";
import { productAPI, shopAPI } from "../../services/api.js";
import { EmptyState } from "../ui/Shared.jsx";
import SavitriLoadingEngine from "../ui/SavitriLoadingEngine.jsx";
import { getProductImage } from "../../utils/productImage.js";
import "./ShopCommerce.css";

const MODES = [["all", "All"], ["shops", "Shops"], ["thikana", "Thikana Local Deals"]];
const conditionName = (value) => ({ new: "New", like_new: "Like New", used: "Used" }[value] || "Used");

function ProductCard({ product, onOrder }) {
  const type = product.listingType || "official_product";
  const shop = product.shopId && typeof product.shopId === "object" ? product.shopId : null;
  const sellerLabel = type === "thikana_resale" ? `Local Resale · ${product.area || "New Town"}` : type === "shop_product" ? `Sold by ${shop?.name || "Partner shop"}` : "Savitri Official";
  return <motion.article layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="sc-product-card">
    <Link to={`/product/${product._id}`} className="sc-product-image"><img src={getProductImage(product)} alt={product.title || product.name} loading="lazy"/><span className="sc-condition">{type === "thikana_resale" ? conditionName(product.condition) : type === "shop_product" ? "Partner shop" : "Official"}</span></Link>
    <div className="sc-product-body"><p className="sc-product-category">{product.category}</p><Link className="sc-product-title" to={`/product/${product._id}`}>{product.title || product.name}</Link>
      {type === "shop_product" && shop?.slug ? <Link className="sc-seller-chip" to={`/shop/${shop.slug}`}>{sellerLabel}<ChevronRight size={13}/></Link> : <span className="sc-seller-chip"><MapPin size={12}/>{sellerLabel}</span>}
      <div className="sc-product-bottom"><strong>₹{Number(product.price || 0).toLocaleString("en-IN")}</strong>{(product.originalPrice || product.comparePrice) > product.price && <del>₹{Number(product.originalPrice || product.comparePrice).toLocaleString("en-IN")}</del>}<button type="button" onClick={() => onOrder(product)}>{type === "thikana_resale" ? "Inquire on WhatsApp" : "Order on WhatsApp"}<ArrowRight size={14}/></button></div>
    </div>
  </motion.article>;
}

function ShopCard({ shop }) {
  return <Link to={`/shop/${shop.slug}`} className="sc-shop-card">
    {shop.logoUrl ? <img src={shop.logoUrl} alt=""/> : <span className="sc-shop-fallback"><Store size={20}/></span>}
    <span><strong>{shop.name}</strong><small>{shop.category} · {shop.area}</small></span>
    {shop.isFeatured && <em>Featured</em>}
  </Link>;
}

function PostListingModal({ onClose, onSubmitted }) {
  const [form, setForm] = useState({ title: "", price: "", category: "", condition: "used", area: "New Town", description: "", sellerName: "", sellerPhone: "" });
  const [files, setFiles] = useState([]), [uploading, setUploading] = useState(false), [saving, setSaving] = useState(false);
  const patch = (key) => (event) => setForm((value) => ({ ...value, [key]: event.target.value }));
  async function submit(event) {
    event.preventDefault(); setSaving(true);
    try {
      let images = [];
      if (files.length) {
        setUploading(true);
        const data = new FormData(); [...files].slice(0, 8).forEach((file) => data.append("images", file));
        const result = await productAPI.uploadThikanaImages(data); images = result.data.images || [];
      }
      const result = await productAPI.submitThikana({ ...form, price: Number(form.price), images });
      toast.success(result.data.message || "Your listing has been submitted for quick verification on Savitri Livings."); onSubmitted(); onClose();
    } catch (error) { toast.error(error.response?.data?.message || "Could not submit this listing. Please try again."); }
    finally { setSaving(false); setUploading(false); }
  }
  return <div className="sc-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><section className="sc-post-modal" role="dialog" aria-modal="true" aria-labelledby="sc-post-title">
    <header><div><p className="sc-eyebrow">THIKANA LOCAL DEALS</p><h2 id="sc-post-title">Post a local item</h2></div><button type="button" className="sc-icon-button" onClick={onClose} aria-label="Close"><X size={19}/></button></header>
    <form onSubmit={submit}><div className="sc-form-grid">
      <label>Item title<input required maxLength={120} value={form.title} onChange={patch("title")} placeholder="What are you selling?"/></label>
      <label>Price (₹)<input required min="0" step="1" type="number" value={form.price} onChange={patch("price")}/></label>
      <label>Category<input required maxLength={80} value={form.category} onChange={patch("category")} placeholder="Furniture, electronics…"/></label>
      <label>Condition<select value={form.condition} onChange={patch("condition")}><option value="new">New</option><option value="like_new">Like new</option><option value="used">Used</option></select></label>
      <label>Area<input maxLength={120} value={form.area} onChange={patch("area")}/></label>
      <label>Your name<input required maxLength={100} value={form.sellerName} onChange={patch("sellerName")}/></label>
      <label className="sc-form-full">WhatsApp / phone <small>Kept private; used by admins to verify your listing.</small><input required type="tel" maxLength={40} value={form.sellerPhone} onChange={patch("sellerPhone")}/></label>
      <label className="sc-form-full">Description<textarea rows={3} maxLength={2000} value={form.description} onChange={patch("description")}/></label>
      <label className="sc-form-full sc-upload-label"><UploadCloud size={17}/> Add photos, up to 8<input type="file" accept="image/png,image/jpeg,image/webp" multiple onChange={(event) => setFiles(event.target.files || [])}/><small>{files.length ? `${files.length} selected` : "JPG, PNG or WebP; up to 5 MB per image"}</small></label>
    </div><p className="sc-private-note">Your phone number is not shown publicly. Listings are reviewed before appearing in Thikana.</p><footer><button className="sc-button-soft" type="button" onClick={onClose}>Cancel</button><button className="sc-button-primary" disabled={saving}>{uploading ? "Uploading photos…" : saving ? "Submitting…" : "Submit for review"}</button></footer></form>
  </section></div>;
}

export default function Shop() {
  const [sp, setSp] = useSearchParams();
  const [products, setProducts] = useState([]), [shops, setShops] = useState([]), [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(() => sp.get("search") || ""), [sort, setSort] = useState(sp.get("sort") || "newest");
  const [showPost, setShowPost] = useState(false), [reloadKey, setReloadKey] = useState(0);
  const tab = MODES.some(([key]) => key === sp.get("tab")) ? sp.get("tab") : "all";
  const shopSlug = sp.get("shop") || "";
  const category = sp.get("category") || "";

  useEffect(() => { shopAPI.getAll().then(({ data }) => setShops(data.shops || [])).catch(() => setShops([])); }, []);
  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = { tab, sort, limit: 60 };
      if (category) params.category = category;
      if (search.trim()) params.search = search.trim();
      if (shopSlug) params.shopSlug = shopSlug;
      const { data } = await productAPI.getAll(params); setProducts(data.products || []);
    } catch { setProducts([]); }
    finally { setLoading(false); }
  }, [tab, category, search, shopSlug, sort, reloadKey]);
  useEffect(() => { const timeout = setTimeout(load, 280); return () => clearTimeout(timeout); }, [load]);

  const categories = useMemo(() => [...new Set(products.map((item) => item.category).filter(Boolean))].sort((a, b) => a.localeCompare(b)), [products]);
  const setQuery = (key, value) => { const next = new URLSearchParams(sp); if (value) next.set(key, value); else next.delete(key); setSp(next); };
  async function orderOnWhatsApp(product) {
    const popup = window.open("about:blank", "_blank");
    try {
      const { data } = await productAPI.whatsappIntent({ productId: product._id, quantity: 1 });
      if (popup) { popup.opener = null; popup.location.href = data.url; } else window.location.assign(data.url);
    } catch (error) { popup?.close(); toast.error(error.response?.data?.message || "WhatsApp ordering is unavailable right now."); }
  }
  const visibleShops = shops.filter((shop) => shop.isActive !== false);
  const partnerShops = visibleShops.filter((shop) => shop.type !== "official");
  const official = visibleShops.filter((shop) => shop.type === "official");

  return <div className="sc-shop-page">
    <header className="sc-shop-hero"><div className="sc-shop-hero-inner"><p className="sc-eyebrow">A little local, a lot to discover</p><h1>Shop Savitri Livings</h1><p>Explore official finds, independent local shops and pre-loved neighbourhood deals.</p>
      <label className="sc-search"><Search size={18}/><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search products, shops, categories and local deals" aria-label="Search products and shops"/>{search && <button type="button" onClick={() => setSearch("")} aria-label="Clear search"><X size={16}/></button>}</label>
    </div></header>
    <main className="sc-shop-main">
      <nav className="sc-mode-tabs" aria-label="Shop categories">{MODES.map(([key, label]) => <button key={key} type="button" aria-pressed={tab === key} onClick={() => { const next = new URLSearchParams(sp); key === "all" ? next.delete("tab") : next.set("tab", key); next.delete("shop"); setSp(next); }}>{label}</button>)}</nav>
      <div className="sc-shop-strip"><button type="button" className={!shopSlug ? "is-active" : ""} onClick={() => setQuery("shop", "")}><Store size={15}/>All Shops</button>{official.map((shop) => <button key={shop._id} type="button" className={shopSlug === shop.slug ? "is-active" : ""} onClick={() => setQuery("shop", shop.slug)}>{shop.logoUrl && <img src={shop.logoUrl} alt=""/>}{shop.name}</button>)}{partnerShops.map((shop) => <button key={shop._id} type="button" className={shopSlug === shop.slug ? "is-active" : ""} onClick={() => setQuery("shop", shop.slug)}>{shop.logoUrl && <img src={shop.logoUrl} alt=""/>}{shop.name}</button>)}</div>
      {tab === "shops" && !shopSlug && partnerShops.length > 0 && <section className="sc-directory"><header><div><p className="sc-eyebrow">INDEPENDENT BUSINESSES</p><h2>Meet local shops</h2></div><span>{partnerShops.length} shops</span></header><div className="sc-shop-grid">{partnerShops.map((shop) => <ShopCard key={shop._id} shop={shop}/>)}</div></section>}
      <div className="sc-results-head"><div><h2>{shopSlug ? shops.find((shop) => shop.slug === shopSlug)?.name || "Shop products" : tab === "thikana" ? "Thikana local deals" : tab === "shops" ? "Partner shop products" : "Explore all products"}</h2><p>{loading ? "Loading listings…" : `${products.length} item${products.length === 1 ? "" : "s"}`}</p></div><div className="sc-results-actions">{tab === "thikana" && <button type="button" className="sc-button-primary" onClick={() => setShowPost(true)}>＋ Post local item</button>}<label className="sc-sort">Sort<select value={sort} onChange={(event) => { setSort(event.target.value); setQuery("sort", event.target.value === "newest" ? "" : event.target.value); }}><option value="newest">Newest</option><option value="price_asc">Price: low to high</option><option value="price_desc">Price: high to low</option></select></label></div></div>
      {categories.length > 0 && <div className="sc-categories"><button type="button" className={!category ? "is-active" : ""} onClick={() => setQuery("category", "")}>All categories</button>{categories.map((item) => <button type="button" key={item} className={category === item ? "is-active" : ""} onClick={() => setQuery("category", item)}><Tag size={12}/>{item}</button>)}</div>}
      {loading ? <SavitriLoadingEngine variant="inline" context={tab === "thikana" ? "nearby Thikana listings" : tab === "shops" ? "local shops and their collections" : "the Savitri Livings catalog"} label="Savitri Intelligence · Shop and local discovery" messages={["Discovering your world...","Finding the right collection...","Connecting possibilities...","Almost ready..."]}/> : products.length ? <motion.div layout className="sc-products-grid"><AnimatePresence>{products.map((product) => <ProductCard key={product._id} product={product} onOrder={orderOnWhatsApp}/>)}</AnimatePresence></motion.div> : <EmptyState title="No items found" message={tab === "thikana" ? "There are no approved local listings yet. You can be the first to post an item." : "Try another search or category."} action={tab === "thikana" ? <button className="sc-button-primary" onClick={() => setShowPost(true)}>Post a local item</button> : <button className="sc-button-soft" onClick={() => { setSearch(""); setQuery("category", ""); setQuery("shop", ""); }}>Clear filters</button>}/>}
      <footer className="sc-shop-footer"><span>Purchases and inquiries are coordinated through Savitri Livings WhatsApp.</span><Link to="/marketplace">Browse community marketplace <ArrowRight size={14}/></Link></footer>
    </main>
    {showPost && <PostListingModal onClose={() => setShowPost(false)} onSubmitted={() => setReloadKey((value) => value + 1)}/>}
  </div>;
}
