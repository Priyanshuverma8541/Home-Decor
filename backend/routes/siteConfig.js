const router = require("express").Router();
const SiteConfig = require("../models/SiteConfig");
const { protect, adminOnly } = require("../middleware/auth");

const seed = async () => {
  let config = await SiteConfig.findOneAndUpdate({ key: "primary" }, { $setOnInsert: { key: "primary" } }, { upsert: true, new: true, setDefaultsOnInsert: true });
  if ((config.secondaryNavVersion || 0) < 2) {
    const next = [...(config.secondaryNav || [])];
    for (const item of SiteConfig.schema.path("secondaryNav").defaultValue()) {
      if (!next.some((entry) => entry.to === item.to)) next.push(item);
    }
    config.secondaryNav = next;
    config.secondaryNavVersion = 2;
    await config.save();
  }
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
    if (input.homepage) {
      const home = input.homepage;
      for (const key of ["eyebrow", "title", "description", "heroImage", "primaryLabel", "primaryUrl", "secondaryLabel", "secondaryUrl"]) {
        if (home[key] !== undefined) {
          const value = String(home[key]).slice(0, key === "description" ? 400 : key === "title" ? 180 : key === "heroImage" ? 1000 : 180);
          current.homepage[key] = key === "primaryUrl" || key === "secondaryUrl" ? safeInternalPath(value, current.homepage[key] || "/") : key === "heroImage" ? safeImageUrl(value, "") : value;
        }
      }
      if (Array.isArray(home.sections)) current.homepage.sections = home.sections.slice(0, 20).map((section, index) => ({
        key: String(section.key || `section-${index}`).replace(/[^a-z0-9-]/gi, "").slice(0, 40),
        title: String(section.title || "").slice(0, 120), description: String(section.description || "").slice(0, 300),
        enabled: section.enabled !== false, order: Number.isFinite(Number(section.order)) ? Number(section.order) : index,
      }));
    }
    current.updatedBy = req.user?._id;
    await current.save();
    res.json({ success: true, config: current });
  } catch (error) { res.status(400).json({ success: false, message: error.message || "Site experience could not be saved" }); }
});

module.exports = router;
