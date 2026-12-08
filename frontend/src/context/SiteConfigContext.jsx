import { createContext, useContext, useEffect, useState } from "react";
import { siteConfigAPI } from "../services/api.js";

const defaults = {
  theme: { preset: "classic", primary: "#5b3c1d", accent: "#c96030", background: "#fffaf3", surface: "#ffffff", text: "#2c1f14", font: "DM Sans", radius: 18 },
  interactions: { motion: "smooth", shadow: "soft", cursor: "default", hideTemplateElements: [] },
  primaryNav: [{ label: "Home", to: "/" }, { label: "Shop", to: "/shop" }, { label: "Living", to: "/living" }, { label: "Games", to: "/games" }],
  secondaryNav: [{ label: "Shop", description: "Lifestyle & finds", to: "/shop", icon: "gem" }, { label: "Living", description: "Homes in Kolkata", to: "/living", icon: "home" }, { label: "SL Explorer", description: "Discover your city", to: "/explorer", icon: "compass" }, { label: "Reels", description: "Watch short videos", to: "/reels", icon: "reels" }, { label: "Career Growth", description: "Talent & employers", to: "/career-growth", icon: "briefcase" }, { label: "Automation", description: "Agents & integrations", to: "/automation", icon: "workflow" }, { label: "Development", description: "Tools & platforms", to: "/development", icon: "code" }, { label: "BuildHub", description: "Build something", to: "/buildhub", icon: "hammer" }, { label: "Games", description: "Play & unwind", to: "/games", icon: "gamepad" }, { label: "SkillUp", description: "Learn & create", to: "/skillup", icon: "book" }, { label: "Earn", description: "Rewards & opportunities", to: "/earn", icon: "coins" }, { label: "My CRM", description: "Contacts & follow-ups", to: "/my-crm", icon: "contact" }],
  homepage: { eyebrow: "SAVITRI LIVINGS · LIFESTYLE · LIVING · MORE", title: "Everyday living,\nthoughtfully brought together.", description: "Discover the things you love, find your next home in Kolkata and explore new opportunities.", primaryLabel: "Explore Savitri Livings", primaryUrl: "/mall", secondaryLabel: "Find a home", secondaryUrl: "/living", sections: [] },
};
const SiteConfigContext = createContext(defaults);
export const useSiteConfig = () => useContext(SiteConfigContext);

export function SiteConfigProvider({ children }) {
  const [config, setConfig] = useState(defaults);
  useEffect(() => { let active = true; siteConfigAPI.get().then(({ data }) => { if (active && data.config) setConfig((old) => ({ ...old, ...data.config, theme: { ...old.theme, ...data.config.theme }, interactions: { ...old.interactions, ...data.config.interactions }, primaryNav: data.config.primaryNav?.length ? data.config.primaryNav : old.primaryNav, secondaryNav: data.config.secondaryNav?.length ? data.config.secondaryNav : old.secondaryNav, homepage: { ...old.homepage, ...data.config.homepage } })); }).catch(() => {}); return () => { active = false; }; }, []);
  useEffect(() => {
    const root = document.documentElement;
    const theme = config.theme || defaults.theme;
    root.dataset.slTheme = theme.preset || "classic";
    const interactions = config.interactions || defaults.interactions;
    root.dataset.slMotion = interactions.motion || "smooth";
    root.dataset.slShadow = interactions.shadow || "soft";
    root.dataset.slCursor = interactions.cursor || "default";
    root.dataset.slHideElements = (interactions.hideTemplateElements || []).join(" ");
    root.style.setProperty("--sl-primary", theme.primary || defaults.theme.primary);
    root.style.setProperty("--sl-accent", theme.accent || defaults.theme.accent);
    root.style.setProperty("--sl-background", theme.background || defaults.theme.background);
    root.style.setProperty("--sl-surface", theme.surface || defaults.theme.surface);
    root.style.setProperty("--sl-text", theme.text || defaults.theme.text);
    root.style.setProperty("--sl-font", `'${String(theme.font || "DM Sans").replace(/[^\w -]/g, "")}', sans-serif`);
    root.style.setProperty("--sl-radius", `${Math.max(0, Math.min(40, Number(theme.radius) || 18))}px`);
    root.style.setProperty("--primary-nav-height", `${Math.max(40, Math.min(180, Number(config.chrome?.primaryNav?.height) || 64)) + Math.max(0, Number(config.chrome?.primaryNav?.topOffset) || 0)}px`);
  }, [config.theme, config.chrome]);
  return <SiteConfigContext.Provider value={config}>{children}</SiteConfigContext.Provider>;
}
