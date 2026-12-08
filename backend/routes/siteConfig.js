const router = require("express").Router();
const SiteConfig = require("../models/SiteConfig");
const { protect, adminOnly } = require("../middleware/auth");

const seed = async () => {
  let config = await SiteConfig.findOneAndUpdate({ key: "primary" }, { $setOnInsert: { key: "primary" } }, { upsert: true, new: true, setDefaultsOnInsert: true });
  let dirty = false;
  if ((config.secondaryNavVersion || 0) < 2) {
    const next = [...(config.secondaryNav || [])];
    for (const item of SiteConfig.schema.path("secondaryNav").defaultValue()) {
      if (!next.some((entry) => entry.to === item.to)) next.push(item);
    }
    config.secondaryNav = next;
    config.secondaryNavVersion = 2;
    dirty = true;
  }
  if ((config.homepageSectionsVersion || 0) < 2) {
    const defaults = SiteConfig.schema.path("homepage.sections").defaultValue();
    const existing = new Map((config.homepage?.sections || []).map((section) => [section.key, section.toObject ? section.toObject() : section]));
    config.homepage.sections = defaults.map((section) => {
      const old = existing.get(section.key) || {};
      existing.delete(section.key);
      return { ...section, ...old, order: section.order, settings: { ...(section.settings || {}), ...(old.settings || {}) } };
    }).concat([...existing.values()].map((section, index) => ({ ...section, order: defaults.length + index })));
    config.homepageSectionsVersion = 2;
    dirty = true;
  }
  if (dirty) await config.save();
  return config;
};
const cleanLinks = (links) => (Array.isArray(links) ? links : []).slice(0, 24).map((link) => ({
  label: String(link?.label || "").trim().slice(0, 40), description: String(link?.description || "").trim().slice(0, 80),
  to: String(link?.to || "/").trim().slice(0, 180), enabled: link?.enabled !== false,
  icon: /^[a-z-]{1,32}$/i.test(String(link?.icon || "")) ? link.icon : "sparkles",
  image: String(link?.image || "").startsWith("/") && !String(link?.image).startsWith("//") || /^https:\/\//i.test(String(link?.image || "")) ? String(link.image).slice(0, 1000) : "",
})).filter((link) => link.label && link.to.startsWith("/") && !link.to.startsWith("//"));
const safeInternalPath = (value, fallback) => {
  const path = String(value || "").trim().slice(0, 180);
  return path.startsWith("/") && !path.startsWith("//") && !/[\r\n]/.test(path) ? path : fallback;
};
const safeImageUrl = (value, fallback) => {
  const url = String(value || "").trim().slice(0, 1000);
  return url.startsWith("/") && !url.startsWith("//") || /^https:\/\//i.test(url) ? url : fallback;
};
const cleanHomeItem = (item = {}) => ({
  title: String(item.title || "").slice(0, 100), description: String(item.description || "").slice(0, 180),
  image: safeImageUrl(item.image, ""), to: safeInternalPath(item.to, "/"), badge: String(item.badge || "").slice(0, 32),
});
const cleanChrome = (input = {}, current = {}) => {
  const result = {};
  const color = (value, fallback) => /^#[0-9a-f]{6}$/i.test(String(value || "")) ? value : fallback;
  const number = (value, fallback, max = 240, min = 0) => Number.isFinite(Number(value)) ? Math.max(min, Math.min(max, Number(value))) : fallback;
  for (const [name, defaults] of Object.entries({
    primaryNav: { enabled: true, background: "#5b3c1d", textColor: "#ffffff", activeColor: "#f4ce7c", borderColor: "#ffffff", height: 64, topOffset: 0, paddingTop: 0, paddingBottom: 0, contentMaxWidth: 1280, horizontalPadding: 16, itemGap: 4, itemPaddingX: 14, fontSize: 14, fontFamily: "DM Sans", radius: 0, logoSize: 34, logoTitle: "Savitri", logoSubtitle: "Livings", logoImage: "/brand/savitri-jewellers-mark.png", showLogo: true, showNotifications: true, sticky: true },
    secondaryNav: { enabled: true, background: "#17483f", textColor: "#21271f", activeColor: "#17483f", accentColor: "#e3bd68", tileBackground: "#fffdf5", maxWidth: 1500, paddingTop: 10, paddingRight: 18, paddingBottom: 10, paddingLeft: 18, marginTop: 8, gap: 12, tileWidth: 118, tilePadding: 7, tileGap: 6, imageHeight: 57, radius: 18, showDescriptions: true },
    footer: { enabled: true, background: "#2d2118", textColor: "#fff5e6", accentColor: "#e7c489", maxWidth: 1260, marginTop: 0, paddingTop: 36, paddingRight: 36, paddingBottom: 28, paddingLeft: 36, columnGap: 36, linkGap: 12, invitationVisible: true, invitationBadge: "ONE CONNECTED WORLD", invitationTitle: "There’s more to Savitri Livings.", invitationDescription: "Shop, discover your city, find business resources and explore what’s next.", primaryCtaLabel: "Explore the Mall", primaryCtaUrl: "/mall", secondaryCtaLabel: "Explore our ecosystem", secondaryCtaUrl: "/ecosystem", brandName: "Savitri Livings", brandTagline: "A growing home for shopping, local discovery, business resources and new ways to connect. Lifestyle · Living · More.", phone: process.env.VITE_WHATSAPP || "6207855397", email: process.env.VITE_CONTACT_EMAIL || "savitrilivings@gmail.com", location: "Serving customers across India", instagram: process.env.VITE_INSTAGRAM || "livingcrafts__", copyright: "All rights reserved.", bottomMessage: "Made for a life with more in it.", groups: [] },
  })) {
    const source = input[name] || {};
    const old = current[name] || {};
    const output = { ...old };
    for (const key of Object.keys(defaults)) if (source[key] !== undefined || old[key] === undefined) output[key] = old[key] !== undefined && source[key] === undefined ? old[key] : defaults[key];
    for (const key of ["background", "textColor", "activeColor", "borderColor", "accentColor", "tileBackground"]) if (source[key] !== undefined) output[key] = color(source[key], old[key] || defaults[key] || "#ffffff");
    const numericKeys = name === "primaryNav" ? ["height", "topOffset", "paddingTop", "paddingBottom", "contentMaxWidth", "horizontalPadding", "itemGap", "itemPaddingX", "fontSize", "radius", "logoSize"] : name === "secondaryNav" ? ["maxWidth", "paddingTop", "paddingRight", "paddingBottom", "paddingLeft", "marginTop", "marginBottom", "gap", "tileWidth", "tilePadding", "tileGap", "imageHeight", "radius"] : ["maxWidth", "marginTop", "paddingTop", "paddingRight", "paddingBottom", "paddingLeft", "columnGap", "linkGap"];
    for (const key of numericKeys) if (source[key] !== undefined) output[key] = number(source[key], old[key] ?? defaults[key], key === "height" ? 180 : key === "fontSize" ? 32 : key === "maxWidth" || key === "contentMaxWidth" ? 1920 : 240, key === "maxWidth" || key === "contentMaxWidth" ? 320 : 0);
    for (const key of ["enabled", "showLogo", "showNotifications", "sticky", "showDescriptions", "invitationVisible"]) if (source[key] !== undefined) output[key] = Boolean(source[key]);
    for (const key of ["logoTitle", "logoSubtitle", "invitationBadge", "invitationTitle", "invitationDescription", "primaryCtaLabel", "secondaryCtaLabel", "brandName", "brandTagline", "phone", "email", "location", "instagram", "copyright", "bottomMessage"]) if (source[key] !== undefined) output[key] = String(source[key]).slice(0, 400);
    if (name === "primaryNav" && source.fontFamily !== undefined) output.fontFamily = ["DM Sans", "Inter", "Poppins", "Georgia", "Arial"].includes(source.fontFamily) ? source.fontFamily : "DM Sans";
    if (source.logoImage !== undefined) output.logoImage = safeImageUrl(source.logoImage, "");
    if (["primaryCtaUrl", "secondaryCtaUrl"].some((key) => source[key] !== undefined)) {
      for (const key of ["primaryCtaUrl", "secondaryCtaUrl"]) if (source[key] !== undefined) output[key] = safeInternalPath(source[key], old[key] || "/");
    }
    if (name === "footer" && Array.isArray(source.groups)) output.groups = source.groups.slice(0, 8).map((group) => ({ title: String(group.title || "").slice(0, 80), links: (Array.isArray(group.links) ? group.links : []).slice(0, 20).map((link) => ({ label: String(link.label || "").slice(0, 80), to: safeInternalPath(link.to, "/"), href: /^https:\/\//i.test(String(link.href || "")) ? String(link.href).slice(0, 500) : "" })).filter((link) => link.label && (link.href || link.to !== "/")) })).filter((group) => group.title);
    result[name] = output;
  }
  return result;
};
function cleanHomeSettings(settings = {}) {
  const result = {};
  for (const key of ["placeholder", "buttonLabel", "productCategory", "emptyMessage", "primaryLabel", "secondaryLabel", "ctaLabel", "layout"]) {
    if (settings[key] !== undefined) result[key] = String(settings[key]).slice(0, 180);
  }
  for (const key of ["image"]) if (settings[key] !== undefined) result[key] = safeImageUrl(settings[key], "");
  for (const key of ["buttonUrl", "primaryUrl", "secondaryUrl", "ctaUrl"]) if (settings[key] !== undefined) result[key] = safeInternalPath(settings[key], "/");
  for (const key of ["background", "textColor"]) if (/^#[0-9a-f]{6}$/i.test(String(settings[key] || ""))) result[key] = settings[key];
  for (const key of ["marginTop", "marginRight", "marginBottom", "marginLeft", "paddingTop", "paddingRight", "paddingBottom", "paddingLeft", "gap", "radius", "minHeight"]) {
    if (settings[key] !== undefined && Number.isFinite(Number(settings[key]))) result[key] = Math.max(0, Math.min(key === "minHeight" ? 1200 : 240, Number(settings[key])));
  }
  if (settings.maxWidth !== undefined) result.maxWidth = Math.max(320, Math.min(1920, Number(settings.maxWidth) || 1320));
  if (["left", "center", "right"].includes(settings.alignment)) result.alignment = settings.alignment;
  if (["contained", "wide", "full"].includes(settings.widthMode)) result.widthMode = settings.widthMode;
  if (Array.isArray(settings.suggestions)) result.suggestions = settings.suggestions.slice(0, 6).map((value) => String(value).slice(0, 120));
  if (Array.isArray(settings.items)) result.items = settings.items.slice(0, 20).map(cleanHomeItem).filter((item) => item.title);
  if (Array.isArray(settings.groups)) result.groups = settings.groups.slice(0, 12).map((group) => ({ title: String(group.title || "").slice(0, 100), items: Array.isArray(group.items) ? group.items.slice(0, 12).map(cleanHomeItem).filter((item) => item.title) : [] })).filter((group) => group.title);
  return result;
}

router.get("/", async (_req, res) => {
  try { const config = await seed(); res.json({ success: true, config }); }
  catch (error) { res.status(500).json({ success: false, message: "Site experience could not be loaded" }); }
});
router.get("/admin", protect, adminOnly, async (_req, res) => {
  try { res.json({ success: true, config: await seed() }); }
  catch (error) { res.status(500).json({ success: false, message: "Site experience could not be loaded" }); }
});
router.put("/", protect, adminOnly, async (req, res) => {
  try {
    const current = await seed();
    const input = req.body || {};
    const allowedPreset = ["classic", "skeuomorphic", "neumorphic", "bento", "glassmorphism"];
    const color = (value, fallback) => /^#[0-9a-fA-F]{6}$/.test(String(value || "")) ? value : fallback;
    if (input.theme) current.theme = {
      preset: allowedPreset.includes(input.theme.preset) ? input.theme.preset : current.theme.preset,
      primary: color(input.theme.primary, current.theme.primary), accent: color(input.theme.accent, current.theme.accent),
      background: color(input.theme.background, current.theme.background), surface: color(input.theme.surface, current.theme.surface),
      text: color(input.theme.text, current.theme.text), font: String(input.theme.font || current.theme.font).replace(/[^\w ,'-]/g, "").slice(0, 60),
      radius: Math.max(0, Math.min(40, Number(input.theme.radius) || 0)),
    };
    if (input.interactions) {
      const options = input.interactions;
      current.interactions = {
        motion: ["subtle", "smooth", "playful", "reduced"].includes(options.motion) ? options.motion : current.interactions.motion,
        shadow: ["soft", "medium", "bold", "none"].includes(options.shadow) ? options.shadow : current.interactions.shadow,
        cursor: ["default", "warm", "mint"].includes(options.cursor) ? options.cursor : current.interactions.cursor,
        hideTemplateElements: Array.isArray(options.hideTemplateElements) ? options.hideTemplateElements.filter((key) => ["carousel", "ai-launcher", "privacy-launcher"].includes(key)).slice(0, 3) : current.interactions.hideTemplateElements,
      };
    }
    if (input.primaryNav) current.primaryNav = cleanLinks(input.primaryNav);
    if (input.secondaryNav) current.secondaryNav = cleanLinks(input.secondaryNav);
    if (input.chrome) current.chrome = cleanChrome(input.chrome, current.chrome || {});
    if (input.homepage) {
      const home = input.homepage;
      for (const key of ["eyebrow", "title", "description", "heroImage", "primaryLabel", "primaryUrl", "secondaryLabel", "secondaryUrl"]) {
        if (home[key] !== undefined) {
          const value = String(home[key]).slice(0, key === "description" ? 400 : key === "title" ? 180 : key === "heroImage" ? 1000 : 180);
          current.homepage[key] = key === "primaryUrl" || key === "secondaryUrl" ? safeInternalPath(value, current.homepage[key] || "/") : key === "heroImage" ? safeImageUrl(value, "") : value;
        }
      }
      if (Array.isArray(home.sections)) {
        const sections = home.sections.slice(0, 20).map((section, index) => ({
        key: String(section.key || `section-${index}`).replace(/[^a-z0-9-]/gi, "").slice(0, 40),
        title: String(section.title || "").slice(0, 180), eyebrow: String(section.eyebrow || "").slice(0, 100), description: String(section.description || "").slice(0, 400), settings: cleanHomeSettings(section.settings),
        enabled: section.enabled !== false, order: Number.isFinite(Number(section.order)) ? Number(section.order) : index,
        }));
        const allowedKeys = new Set(["livings-ai", "categories", "digital-products", "popular", "popular-2", "arcade", "personal", "hero"]);
        const filtered = sections.filter((section) => allowedKeys.has(section.key));
        filtered.sort((a, b) => a.key === "hero" ? 1 : b.key === "hero" ? -1 : a.order - b.order);
        current.homepage.sections = filtered.map((section, index) => ({ ...section, order: index }));
        current.homepageSectionsVersion = 2;
      }
    }
    current.updatedBy = req.user?._id;
    await current.save();
    res.json({ success: true, config: current });
  } catch (error) { res.status(400).json({ success: false, message: error.message || "Site experience could not be saved" }); }
});

module.exports = router;
