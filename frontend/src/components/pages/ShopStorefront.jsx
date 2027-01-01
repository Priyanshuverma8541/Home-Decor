import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowRight, Check, MapPin, Share2, Store } from "lucide-react";
import toast from "react-hot-toast";
import { productAPI, shopAPI } from "../../services/api.js";
import { getProductImage } from "../../utils/productImage.js";
import "./ShopCommerce.css";

export default function ShopStorefront() {
  const { slug } = useParams();
  const [shop, setShop] = useState(null), [products, setProducts] = useState([]), [category, setCategory] = useState("All"), [loading, setLoading] = useState(true);
  useEffect(() => { let alive = true; setLoading(true); shopAPI.getOne(slug).then(({ data }) => { if (alive) { setShop(data.shop); setProducts(data.products || []); } }).catch(() => { if (alive) setShop(null); }).finally(() => { if (alive) setLoading(false); }); return () => { alive = false; }; }, [slug]);
  const categories = useMemo(() => [...new Set(products.map((product) => product.category).filter(Boolean))], [products]);
  const visible = category === "All" ? products : products.filter((product) => product.category === category);
  async function order(product) {
    const popup = window.open("about:blank", "_blank");
    try { const { data } = await productAPI.whatsappIntent({ productId: product._id }); if (popup) { popup.opener = null; popup.location.href = data.url; } else window.location.assign(data.url); }
    catch (error) { popup?.close(); toast.error(error.response?.data?.message || "Could not open WhatsApp."); }
  }
  async function share() { try { await navigator.clipboard.writeText(window.location.href); toast.success("Shop link copied"); } catch { toast.error("Could not copy the shop link"); } }
  if (loading) return <main className="sc-store-loading"><p className="sc-eyebrow">SAVITRI LIVINGS · SHOP</p><h1>Opening the shop…</h1><div className="sc-products-grid">{Array.from({ length: 4 }, (_, index) => <div key={index} className="sc-product-card" aria-hidden="true"><div className="sc-product-image"/><div className="sc-product-body"><div className="sc-product-category">Loading</div><div className="sc-product-title">Please wait</div></div></div>)}</div></main>;
  if (!shop) return <main className="sc-store-loading"><h1>Shop not found</h1><p>This shop may be unavailable or its link may have changed.</p><Link className="sc-button-primary" to="/shop">Return to Shop</Link></main>;
  return <main className="sc-shop-main sc-storefront-page">
    <header className="sc-store-hero" style={shop.bannerUrl ? { backgroundImage: `linear-gradient(90deg,#14271dd9,#14271d52),url("${shop.bannerUrl}")` } : undefined}>
      {shop.logoUrl ? <img className="sc-store-logo" src={shop.logoUrl} alt=""/> : <span className="sc-store-logo sc-shop-fallback"><Store size={28}/></span>}
      <div className="sc-store-copy"><p className="sc-eyebrow">{shop.category}{shop.isFeatured ? " · FEATURED" : ""}</p><h1>{shop.name}</h1>{shop.tagline && <p>{shop.tagline}</p>}<div className="sc-store-meta">{shop.area && <span><MapPin size={14}/>{shop.area}</span>}{shop.address && <span>{shop.address}</span>}{shop.timings && <span>{shop.timings}</span>}</div></div>
      <button className="sc-store-share" type="button" onClick={share}><Share2 size={15}/>Share shop link</button>
    </header>
    {shop.description && <p className="sc-store-description">{shop.description}</p>}
    <div className="sc-store-proof"><span><Check size={15}/>{shop.type === "official" ? "Savitri Livings Official" : "Savitri Livings partner"}</span><span>{products.length} items listed</span><span>{Number(shop.stats?.storeViews || 0)} shop visits</span></div>
    <div className="sc-categories sc-store-categories"><button className={category === "All" ? "is-active" : ""} onClick={() => setCategory("All")}>All products</button>{categories.map((item) => <button key={item} className={category === item ? "is-active" : ""} onClick={() => setCategory(item)}>{item}</button>)}</div>
    <header className="sc-store-products-head"><div><h2>{category === "All" ? "Shop collection" : category}</h2><p>{visible.length} item{visible.length === 1 ? "" : "s"} in this selection</p></div></header>
    {visible.length ? <section className="sc-products-grid">{visible.map((product) => <article key={product._id} className="sc-product-card"><Link to={`/product/${product._id}`} className="sc-product-image"><img src={getProductImage(product)} alt={product.title || product.name} loading="lazy"/><span className="sc-condition">Sold by {shop.name}</span></Link><div className="sc-product-body"><p className="sc-product-category">{product.category}</p><Link className="sc-product-title" to={`/product/${product._id}`}>{product.title || product.name}</Link><div className="sc-product-bottom"><strong>₹{Number(product.price || 0).toLocaleString("en-IN")}</strong><button type="button" onClick={() => order(product)}>Order on WhatsApp <ArrowRight size={14}/></button></div></div></article>)}</section> : <p className="sc-store-empty">This shop has no products in this category yet.</p>}
  </main>;
}
