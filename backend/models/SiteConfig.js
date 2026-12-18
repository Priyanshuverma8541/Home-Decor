const mongoose = require("mongoose");

const linkSchema = new mongoose.Schema({
  label: { type: String, trim: true, maxlength: 40 },
  description: { type: String, trim: true, maxlength: 80, default: "" },
  to: { type: String, trim: true, maxlength: 180 },
  enabled: { type: Boolean, default: true },
  icon: { type: String, trim: true, maxlength: 32, default: "sparkles" },
  image: { type: String, trim: true, maxlength: 1000, default: "" },
}, { _id: false });

const defaultHomepageSections = [
  { key: "livings-ai", title: "Ask LivingsAI anything", eyebrow: "YOUR SAVITRI GUIDE", description: "Search the whole Savitri Livings experience with one helpful AI assistant.", enabled: true, order: 0, settings: { placeholder: "Ask about shopping, homes, careers, games, or anything else…", buttonLabel: "Ask LivingsAI" } },
  { key: "categories", title: "Explore Savitri", eyebrow: "FIND YOUR NEXT THING", description: "Choose a world to explore, with helpful shortcuts inside each one.", enabled: true, order: 1, settings: { groups: [
    { title: "Shop your style", items: [{ title: "Jewellery", description: "Everyday & occasion", image: "/brand/campaign/jewellery.webp", to: "/shop" }, { title: "Fashion", description: "Style for every day", image: "/brand/campaign/growth-livings.webp", to: "/shop?search=fashion" }, { title: "Home décor", description: "Make room feel like home", image: "/brand/home.png", to: "/shop?search=home" }, { title: "Gifts", description: "Thoughtful little finds", image: "/brand/campaign/sl-business.webp", to: "/shop?search=gifts" }] },
    { title: "Find your place", items: [{ title: "Rent a home", description: "Tell us what you need", image: "/brand/home.png", to: "/living?intent=rent" }, { title: "Buy a property", description: "Explore homes for sale", image: "/brand/mall-hero.webp", to: "/living?intent=buy" }, { title: "Local listings", description: "Explore Kolkata", image: "/brand/campaign/thikana.webp", to: "/marketplace" }, { title: "SL Explorer", description: "Discover your city", image: "/brand/campaign/thikana.webp", to: "/explorer" }] },
    { title: "Grow & learn", items: [{ title: "Career Growth", description: "Roles & employers", image: "/brand/campaign/growth-livings.webp", to: "/career-growth" }, { title: "SaviNexa jobs", description: "Find a real opening", image: "/brand/campaign/gangabhog-savinexa.webp", to: "/savitri-savinexa" }, { title: "SkillUp", description: "Learn & create", image: "/brand/campaign/portfolio-ai.webp", to: "/skillup" }, { title: "BuildHub", description: "Build something", image: "/brand/campaign/buildhub.webp", to: "/buildhub" }] },
    { title: "Play & discover", items: [{ title: "Games", description: "Play & unwind", image: "/brand/campaign/toolhub.webp", to: "/games" }, { title: "Reels", description: "Watch short videos", image: "/brand/mall-hero-ecosystem.webp", to: "/reels" }, { title: "Automation", description: "Agents & integrations", image: "/brand/campaign/toolhub.webp", to: "/automation" }, { title: "Digital tools", description: "Create and explore", image: "/brand/campaign/website-builder.webp", to: "/development" }] },
  ] } },
  { key: "digital-products", title: "Digital products & tools", eyebrow: "MADE TO HELP YOU MOVE FORWARD", description: "Useful digital experiences from across Savitri Livings.", enabled: true, order: 2, settings: { items: [{ title: "BuildHub", description: "Launch a project with a focused build team.", image: "/brand/campaign/buildhub.webp", to: "/buildhub", badge: "BUILD" }, { title: "Website Builder", description: "Design and publish your own pages.", image: "/brand/campaign/website-builder.webp", to: "/portfolio-builder", badge: "CREATE" }, { title: "LivingsAI", description: "Get answers and explore the platform.", image: "/brand/campaign/portfolio-ai.webp", to: "/livings-ai", badge: "AI" }, { title: "SkillUp", description: "Learn practical skills and share your work.", image: "/brand/campaign/growth-livings.webp", to: "/skillup", badge: "LEARN" }] } },
  { key: "popular", title: "Popular right now", eyebrow: "POPULAR IN THE SHOP", description: "A few customer favourites to get you started.", enabled: true, order: 3, settings: { productCategory: "" } },
  { key: "popular-2", title: "Popular across Savitri", eyebrow: "MORE TO EXPLORE", description: "Popular places to go next across the platform.", enabled: true, order: 4, settings: { items: [{ title: "Explore Kolkata", description: "Local discoveries and places", image: "/brand/campaign/thikana.webp", to: "/explorer" }, { title: "Find a home", description: "Rent and sale enquiries", image: "/brand/home.png", to: "/living" }, { title: "Career Growth", description: "Companies and open roles", image: "/brand/campaign/growth-livings.webp", to: "/career-growth" }, { title: "Savitri Arcade", description: "Play the latest games", image: "/brand/campaign/toolhub.webp", to: "/games" }] } },
  { key: "arcade", title: "Hit Machar!", eyebrow: "SAVITRI ARCADE · NEW", description: "100 hits earn 1 SL Point. Take aim and see how long you can survive.", enabled: true, order: 5, settings: { buttonLabel: "Play now", buttonUrl: "/games/hit-machar", image: "/brand/campaign/toolhub.webp" } },
  { key: "personal", title: "What would make life easier in {city}?", eyebrow: "YOUR SAVITRI LIVINGS EXPERIENCE", description: "Find local discoveries, explore property options in Kolkata or tell us what you’re looking for.", enabled: true, order: 6, settings: { primaryLabel: "Explore your city", primaryUrl: "/explorer", secondaryLabel: "Explore Living", secondaryUrl: "/living", image: "/brand/home.png" } },
  { key: "hero", title: "Everyday living,\nthoughtfully brought together.", eyebrow: "SAVITRI LIVINGS · LIFESTYLE · LIVING · MORE", description: "Discover the things you love, find your next home in Kolkata and explore new opportunities.", enabled: true, order: -1, settings: { image: "/brand/home.png", primaryLabel: "Explore Savitri Livings", primaryUrl: "/mall", secondaryLabel: "Find a home", secondaryUrl: "/living" } },
];

const siteConfigSchema = new mongoose.Schema({
  key: { type: String, unique: true, default: "primary" },
  theme: {
    preset: { type: String, enum: ["classic", "skeuomorphic", "neumorphic", "bento", "glassmorphism"], default: "classic" },
    primary: { type: String, default: "#5b3c1d", match: /^#[0-9a-fA-F]{6}$/ },
    accent: { type: String, default: "#c96030", match: /^#[0-9a-fA-F]{6}$/ },
    background: { type: String, default: "#fffaf3", match: /^#[0-9a-fA-F]{6}$/ },
    surface: { type: String, default: "#ffffff", match: /^#[0-9a-fA-F]{6}$/ },
    text: { type: String, default: "#2c1f14", match: /^#[0-9a-fA-F]{6}$/ },
    font: { type: String, default: "DM Sans", maxlength: 60 },
    radius: { type: Number, default: 18, min: 0, max: 40 },
  },
  interactions: {
    motion: { type: String, enum: ["subtle", "smooth", "playful", "reduced"], default: "smooth" },
    shadow: { type: String, enum: ["soft", "medium", "bold", "none"], default: "soft" },
    cursor: { type: String, enum: ["default", "warm", "mint"], default: "default" },
    hideTemplateElements: { type: [String], default: [] },
  },
  primaryNav: { type: [linkSchema], default: [
    { label: "Home", to: "/", icon: "home" }, { label: "Shop", to: "/shop", icon: "store" }, { label: "Living", to: "/living", icon: "house" }, { label: "Games", to: "/games", icon: "gamepad" },
  ] },
  secondaryNav: { type: [linkSchema], default: [
    { label: "Shop", description: "Lifestyle & finds", to: "/shop", icon: "gem", image: "/brand/campaign/jewellery.webp" }, { label: "Living", description: "Homes in Kolkata", to: "/living", icon: "home", image: "/brand/home.png" }, { label: "SL Explorer", description: "Discover your city", to: "/explorer", icon: "compass", image: "/brand/campaign/thikana.webp" }, { label: "Reels", description: "Watch short videos", to: "/reels", icon: "reels", image: "/brand/mall-hero-ecosystem.webp" }, { label: "Career Growth", description: "Talent & employers", to: "/career-growth", icon: "briefcase", image: "/brand/campaign/growth-livings.webp" }, { label: "Automation", description: "Agents & integrations", to: "/automation", icon: "workflow", image: "/brand/campaign/toolhub.webp" }, { label: "Development", description: "Tools & platforms", to: "/development", icon: "code", image: "/brand/campaign/portfolio-ai.webp" }, { label: "BuildHub", description: "Build something", to: "/buildhub", icon: "hammer", image: "/brand/campaign/buildhub.webp" }, { label: "Games", description: "Play & unwind", to: "/games", icon: "gamepad", image: "/brand/campaign/toolhub.webp" }, { label: "SkillUp", description: "Learn & create", to: "/skillup", icon: "book", image: "/brand/campaign/growth-livings.webp" }, { label: "Earn", description: "Rewards & opportunities", to: "/earn", icon: "coins", image: "/brand/campaign/sl-business.webp" }, { label: "My CRM", description: "Contacts & follow-ups", to: "/my-crm", icon: "contact", image: "/brand/campaign/toolhub.webp" },
  ] },
  secondaryNavVersion: { type: Number, default: 0 },
  chrome: { type: mongoose.Schema.Types.Mixed, default: {} },
  homepage: {
    eyebrow: { type: String, default: "SAVITRI LIVINGS · LIFESTYLE · LIVING · MORE", maxlength: 100 },
    title: { type: String, default: "Everyday living,\nthoughtfully brought together.", maxlength: 180 },
    description: { type: String, default: "Discover the things you love, find your next home in Kolkata and explore new opportunities.", maxlength: 400 },
    heroImage: { type: String, default: "", maxlength: 1000 },
    primaryLabel: { type: String, default: "Explore Savitri Livings", maxlength: 60 },
    primaryUrl: { type: String, default: "/mall", maxlength: 180 },
    secondaryLabel: { type: String, default: "Find a home", maxlength: 60 },
    secondaryUrl: { type: String, default: "/living", maxlength: 180 },
    sections: { type: [{ key: { type: String, required: true }, title: String, eyebrow: String, description: String, enabled: { type: Boolean, default: true }, order: { type: Number, default: 0 }, settings: { type: mongoose.Schema.Types.Mixed, default: {} } }], default: defaultHomepageSections },
  },
  homepageSectionsVersion: { type: Number, default: 0 },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
}, { timestamps: true, minimize: false });

module.exports = mongoose.model("SiteConfig", siteConfigSchema);
