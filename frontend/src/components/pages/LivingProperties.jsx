import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowRight, BedDouble, Building2, CheckCircle2, ChevronRight, MapPin, Search, Send, ShieldCheck } from "lucide-react";
import { leadAPI, marketplaceAPI } from "../../services/api.js";
import ContentEngagement from "../ui/ContentEngagement.jsx";
import "./LivingPages.css";

const propertyHero = "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1800&q=84";
const rentalPhoto = "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1000&q=82";
const salePhoto = "https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=1000&q=82";
const cardPhoto = (listing) => listing.images?.[0] || (typeof listing.attributes?.image === "string" ? listing.attributes.image : "");

export default function LivingProperties() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [intent, setIntent] = useState(searchParams.get("intent") === "buy" ? "buy" : "rent");
  const [categories, setCategories] = useState([]);
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [search, setSearch] = useState("");
  const [form, setForm] = useState({ name: "", phone: "", email: "", locality: "", budget: "", details: "", contactConsent: false });
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState("");
  const [formError, setFormError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => { setIntent(searchParams.get("intent") === "buy" ? "buy" : "rent"); }, [searchParams]);
  useEffect(() => {
    let active = true;
    setLoading(true); setLoadError("");
    Promise.all([marketplaceAPI.categories(), marketplaceAPI.listings({ city: "Kolkata", limit: 100 })]).then(async ([categoryResponse, listingResponse]) => {
      const availableCategories = categoryResponse.data.categories || [];
      const propertyCategories = availableCategories.filter((category) => /property|real.?estate|housing|homes?/i.test(`${category.name} ${category.slug}`));
      let propertyListings = (listingResponse.data.listings || []).filter((listing) => propertyCategories.some((category) => category.slug === listing.category));
      if (propertyCategories.length) {
        const results = await Promise.all(propertyCategories.map((category) => marketplaceAPI.listings({ city: "Kolkata", category: category.slug, limit: 100 })));
        propertyListings = results.flatMap((result) => result.data.listings || []);
      }
      const uniqueListings = [...new Map(propertyListings.map((listing) => [listing._id, listing])).values()];
      if (active) { setCategories(propertyCategories); setListings(uniqueListings); }
    }).catch((error) => { if (active) setLoadError(error.response?.data?.message || "Kolkata property listings could not be loaded right now."); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [reloadKey]);

  const visibleListings = useMemo(() => listings.filter((listing) => {
    const categoryName = categories.find((category) => category.slug === listing.category)?.name || "";
    const attributes = listing.attributes && typeof listing.attributes === "object" ? Object.values(listing.attributes).join(" ") : "";
    const haystack = `${categoryName} ${listing.subcategory} ${listing.title} ${listing.description} ${attributes}`.toLowerCase();
    const realEstate = /property|real.?estate|housing|flat|apartment|house|villa|rent|rental|lease|sale|buy/i.test(haystack);
    const matchesIntent = intent === "rent" ? /rent|rental|lease|monthly/i.test(haystack) : /sale|sell|buy|purchase|ownership/i.test(haystack);
    return realEstate && matchesIntent && (!search.trim() || haystack.includes(search.trim().toLowerCase()));
  }), [listings, categories, intent, search]);

  const chooseIntent = (value) => { setIntent(value); setSearchParams(value === "buy" ? { intent: "buy" } : { intent: "rent" }, { replace: true }); };
  const update = (key, value) => setForm((current) => ({ ...current, [key]: value }));
  const submit = async (event) => {
    event.preventDefault(); setSending(true); setMessage(""); setFormError("");
    try {
      const kind = intent === "rent" ? "Rental property" : "Property purchase";
      const interests = [kind, form.locality && `Preferred area: ${form.locality}`, form.details].filter(Boolean).map((item) => item.slice(0, 120));
      await leadAPI.create({ name: form.name, phone: form.phone, email: form.email, city: "Kolkata", source: "website", interestedIn: interests, budget: form.budget, tags: ["living-property-enquiry", intent], contactConsent: { granted: true, context: "savitri-livings-property-enquiry" } });
      setMessage("Your property enquiry has been sent to the Savitri Livings team. We’ll follow up using the contact details you provided.");
      setForm({ name: "", phone: "", email: "", locality: "", budget: "", details: "", contactConsent: false });
    } catch (error) { setFormError(error.response?.data?.message || "We couldn’t send your enquiry. Please try again."); }
    finally { setSending(false); }
  };

  useEffect(() => { const oldTitle = document.title; document.title = "Living in Kolkata | Savitri Livings"; return () => { document.title = oldTitle; }; }, []);

  return <main className="sl-living-page">
    <section className="sl-living-hero"><img src={propertyHero} alt="Contemporary Kolkata home interior" fetchPriority="high"/><div className="sl-living-hero-shade"/><div className="sl-living-hero-copy"><span className="sl-living-kicker"><MapPin size={14}/> KOLKATA · LIVING</span><h1>Find a place<br/><em>to call your own.</em></h1><p>Explore available rentals and homes for sale in Kolkata, or share your requirements with our team.</p><div className="sl-living-hero-actions"><button type="button" onClick={() => { chooseIntent("rent"); document.getElementById("sl-property-listings")?.scrollIntoView({ behavior: "smooth" }); }}>Find a rental <ArrowRight size={15}/></button><button type="button" onClick={() => { chooseIntent("buy"); document.getElementById("sl-property-listings")?.scrollIntoView({ behavior: "smooth" }); }}>Buy a home <Building2 size={15}/></button></div></div></section>

    <section className="sl-living-options" aria-label="Property options"><button type="button" onClick={() => chooseIntent("rent")} className={intent === "rent" ? "active" : ""}><span><BedDouble size={20}/></span><b>Homes for rent</b><small>Find a rental that fits your needs</small><i>Explore rentals <ChevronRight size={14}/></i></button><button type="button" onClick={() => chooseIntent("buy")} className={intent === "buy" ? "active" : ""}><span><Building2 size={20}/></span><b>Homes for sale</b><small>Explore properties to buy in Kolkata</small><i>Explore homes <ChevronRight size={14}/></i></button></section>

    <section className="sl-living-listings" id="sl-property-listings"><div className="sl-living-section-head"><div><span className="sl-living-kicker sl-living-dark-kicker">KOLKATA PROPERTY DISCOVERY</span><h2>{intent === "rent" ? "Homes for rent" : "Homes for sale"}</h2><p>Listings shown here come from the Savitri Livings Thikana marketplace.</p></div><label className="sl-living-search"><Search size={16}/><input aria-label="Search Kolkata properties" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search area or property"/></label></div>
      {loading ? <div className="sl-living-listing-grid">{[0,1,2].map((item) => <div className="sl-living-skeleton" key={item}/>)}</div> : loadError ? <div className="sl-living-empty" role="alert"><p>{loadError}</p><button type="button" onClick={() => setReloadKey((key) => key + 1)}>Try again</button></div> : visibleListings.length ? <div className="sl-living-listing-grid">{visibleListings.map((listing) => <Link className="sl-living-listing-card" to={`/marketplace/listing/${listing._id}`} key={listing._id}><div>{cardPhoto(listing) ? <img src={cardPhoto(listing)} alt={listing.title} loading="lazy"/> : <img src={intent === "rent" ? rentalPhoto : salePhoto} alt="" loading="lazy"/>}<span>{intent === "rent" ? "For rent" : "For sale"}</span></div><section><small><MapPin size={12}/>{listing.location?.area || listing.location?.city || "Kolkata"}</small><h3>{listing.title}</h3><p>{listing.description || listing.subcategory}</p><strong>{listing.price ? `₹${Number(listing.price).toLocaleString("en-IN")}${intent === "rent" ? " / month" : ""}` : "Contact for price"}</strong></section></Link>)}</div> : <div className="sl-living-empty"><span><Building2 size={21}/></span><h3>No active {intent === "rent" ? "rental" : "sale"} listings right now</h3><p>Share your preferred area and budget below. Our team can record your request and follow up when a matching listing is available.</p><button type="button" onClick={() => document.getElementById("sl-property-enquiry")?.scrollIntoView({ behavior: "smooth", block: "center" })}>Send a property enquiry <ArrowRight size={14}/></button></div>}
    </section>

    <section className="sl-living-highlights"><article><img src={rentalPhoto} alt="Modern house exterior with a garden" loading="lazy"/><div><span>01 · RENT</span><h2>A rental that works for your life.</h2><p>Tell us your preferred neighbourhood, budget and move-in needs.</p><button type="button" onClick={() => { chooseIntent("rent"); document.getElementById("sl-property-enquiry")?.scrollIntoView({ behavior: "smooth", block: "center" }); }}>Enquire about renting <ArrowRight size={14}/></button></div></article><article><img src={salePhoto} alt="Warm contemporary home ready for its next owner" loading="lazy"/><div><span>02 · BUY</span><h2>Make room for what’s next.</h2><p>Share the kind of home you hope to buy in Kolkata.</p><button type="button" onClick={() => { chooseIntent("buy"); document.getElementById("sl-property-enquiry")?.scrollIntoView({ behavior: "smooth", block: "center" }); }}>Enquire about buying <ArrowRight size={14}/></button></div></article></section>

    <section className="sl-living-enquiry" id="sl-property-enquiry"><div className="sl-living-enquiry-copy"><span className="sl-living-kicker sl-living-dark-kicker">PERSONAL PROPERTY SUPPORT</span><h2>Tell us what home means to you.</h2><p>Send your requirements to Savitri Livings. A team member can follow up about rentals or properties for sale in Kolkata.</p><div><span><ShieldCheck size={16}/> Your enquiry goes to our Savitri Livings team</span><span><MapPin size={16}/> Kolkata property requests</span></div></div><form onSubmit={submit}><div className="sl-living-intent"><button type="button" className={intent === "rent" ? "active" : ""} onClick={() => chooseIntent("rent")}>I’m looking to rent</button><button type="button" className={intent === "buy" ? "active" : ""} onClick={() => chooseIntent("buy")}>I’m looking to buy</button></div><div className="sl-living-form-grid"><label>Your name<input required maxLength={120} value={form.name} onChange={(event) => update("name", event.target.value)} autoComplete="name"/></label><label>Phone or WhatsApp<input required type="tel" maxLength={24} value={form.phone} onChange={(event) => update("phone", event.target.value)} autoComplete="tel"/></label><label>Email (optional)<input type="email" maxLength={254} value={form.email} onChange={(event) => update("email", event.target.value)} autoComplete="email"/></label><label>Preferred area in Kolkata<input value={form.locality} maxLength={120} onChange={(event) => update("locality", event.target.value)} placeholder="e.g. New Town, Salt Lake"/></label><label>Budget (optional)<input value={form.budget} maxLength={80} onChange={(event) => update("budget", event.target.value)} placeholder={intent === "rent" ? "Monthly budget" : "Approximate budget"}/></label><label className="sl-living-wide">Tell us what you’re looking for<textarea rows={3} maxLength={800} value={form.details} onChange={(event) => update("details", event.target.value)} placeholder="Bedrooms, preferred area, timeline or other needs"/></label></div><label className="sl-living-consent"><input type="checkbox" required checked={form.contactConsent} onChange={(event) => update("contactConsent", event.target.checked)}/><span>I agree that Savitri Livings may contact me about this property enquiry.</span></label>{formError && <p className="sl-living-form-error" role="alert">{formError}</p>}{message && <p className="sl-living-form-success" role="status"><CheckCircle2 size={17}/>{message}</p>}<button className="sl-living-submit" type="submit" disabled={sending}>{sending ? "Sending enquiry…" : "Send property enquiry"}<Send size={15}/></button></form></section>
    <ContentEngagement targetType="service" targetId="living-properties" targetName="Living Properties"/>
  </main>;
}
