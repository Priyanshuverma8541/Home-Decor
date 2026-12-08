import { NavLink, useLocation } from "react-router-dom";
import { BriefcaseBusiness, Bus, Clapperboard, Code2, Coins, Compass, ContactRound, Gamepad2, Gem, Hammer, Home, BookOpen, Workflow } from "lucide-react";
import { useAuth } from "../../context/AuthContext.jsx";
import { useSiteConfig } from "../../context/SiteConfigContext.jsx";

const iconMap = { gem: Gem, compass: Compass, briefcase: BriefcaseBusiness, gamepad: Gamepad2, code: Code2, hammer: Hammer, book: BookOpen, coins: Coins, bus: Bus, workflow: Workflow, contact: ContactRound, home: Home, reels: Clapperboard };
const fallbackNav = [
  { label: "Shop", description: "Lifestyle & finds", to: "/shop", icon: "gem", image: "/brand/campaign/jewellery.webp" },
  { label: "Living", description: "Homes in Kolkata", to: "/living", icon: "home", image: "/brand/home.png" },
  { label: "SL Explorer", description: "Discover your city", to: "/explorer", icon: "compass", image: "/brand/campaign/thikana.webp" },
  { label: "Reels", description: "Watch short videos", to: "/reels", icon: "reels", image: "/brand/mall-hero-ecosystem.webp" },
  { label: "Career Growth", description: "Talent & employers", to: "/career-growth", icon: "briefcase", image: "/brand/campaign/growth-livings.webp" },
  { label: "Automation", description: "Agents & integrations", to: "/automation", icon: "workflow", image: "/brand/campaign/toolhub.webp" },
  { label: "Development", description: "Tools & platforms", to: "/development", icon: "code", image: "/brand/campaign/portfolio-ai.webp" },
  { label: "BuildHub", description: "Build something", to: "/buildhub", icon: "hammer", image: "/brand/campaign/buildhub.webp" },
  { label: "Games", description: "Play & unwind", to: "/games", icon: "gamepad", image: "/brand/campaign/toolhub.webp" },
  { label: "SkillUp", description: "Learn & create", to: "/skillup", icon: "book", image: "/brand/campaign/growth-livings.webp" },
  { label: "Earn", description: "Rewards & opportunities", to: "/earn", icon: "coins", image: "/brand/campaign/sl-business.webp" },
  { label: "My CRM", description: "Contacts & follow-ups", to: "/my-crm", icon: "contact", image: "/brand/campaign/toolhub.webp" },
];
const tileBackgrounds = ["#fff0c2", "#e3f1e7", "#ffe3e3", "#e4edff", "#f2e7ff", "#e3f5f0"];

export default function ExperienceSwitcher({ hidden = false, homepage = false }) {
  const { pathname } = useLocation();
  const { user } = useAuth();
  const config = useSiteConfig();
  const design = { background: "#17483f", textColor: "#21271f", activeColor: "#17483f", accentColor: "#e3bd68", tileBackground: "#fffdf5", maxWidth: 1500, paddingTop: 10, paddingRight: 18, paddingBottom: 10, paddingLeft: 18, marginTop: 8, gap: 12, tileWidth: 118, tilePadding: 7, tileGap: 6, imageHeight: 57, radius: 18, showDescriptions: true, ...(config.chrome?.secondaryNav || {}) };
  const configuredMarginTop = Math.max(0, Number(design.marginTop) || 0);
  const primaryNav = config.chrome?.primaryNav || {};
  const primaryNavSpace = primaryNav.enabled === false ? 0 : Math.max(40, Math.min(180, Number(primaryNav.height) || 64)) + Math.max(0, Number(primaryNav.topOffset) || 0);
  const navOffset = primaryNavSpace ? `calc(${primaryNavSpace}px + ${configuredMarginTop}px)` : `${configuredMarginTop}px`;
  const configured = Array.isArray(config.secondaryNav) && config.secondaryNav.length ? config.secondaryNav : fallbackNav;
  const tabs = configured.filter((item) => item.enabled !== false && (item.to !== "/my-crm" || Boolean(user)));
  if (hidden || design.enabled === false) return null;
  return <nav className={`experience-switcher${homepage ? " experience-switcher-home" : ""}`} aria-label="Savitri Livings destinations" style={{ background: design.background, padding: `${design.paddingTop}px ${design.paddingRight}px ${design.paddingBottom}px ${design.paddingLeft}px`, marginTop: navOffset, marginBottom: design.marginBottom, "--secondary-nav-margin-top": `${configuredMarginTop}px`, width: homepage ? `min(100%, ${design.maxWidth}px)` : undefined, maxWidth: homepage ? design.maxWidth : undefined, borderRadius: homepage ? design.radius : undefined, color: design.textColor }}>
    <div className="experience-switcher-track" style={{ maxWidth: design.maxWidth, gap: design.gap }}>
      {tabs.map((item, index) => {
        const Icon = iconMap[item.icon] || Gamepad2;
        const active = pathname === item.to || (item.to === "/shop" && (pathname === "/" || pathname.startsWith("/product/")));
        const className = `experience-tab${active ? " is-active" : ""}`;
        return <NavLink key={`${item.to}-${item.label}`} to={item.to || "/"} title={item.description || item.label} className={className} aria-current={active ? "page" : undefined} style={{ flexBasis: design.tileWidth, padding: design.tilePadding, gap: design.tileGap, borderRadius: design.radius, background: design.tileBackground, color: active ? design.activeColor : design.textColor, "--secondary-active": design.accentColor, "--secondary-active-text": design.activeColor }}>
          <span className="experience-tab-art" style={{ backgroundColor: tileBackgrounds[index % tileBackgrounds.length], height: design.imageHeight }}>
            {item.image ? <img src={item.image} alt="" loading="lazy"/> : <Icon aria-hidden="true" size={34} strokeWidth={1.7}/>}
          </span>
          <span className="experience-tab-copy"><strong>{item.label}</strong>{design.showDescriptions && item.description && <small>{item.description}</small>}</span>
        </NavLink>;
      })}
    </div>
    <style>{`
      .experience-switcher{position:sticky;top:calc(var(--primary-nav-height,64px) + var(--secondary-nav-margin-top,8px));z-index:90;min-height:112px;margin-top:calc(var(--primary-nav-height,64px) + var(--secondary-nav-margin-top,8px));padding:10px 18px;background:#17483f;overflow:hidden}
      .experience-switcher-track{width:min(100%,1500px);height:100%;min-height:92px;margin:0 auto;display:flex;align-items:center;justify-content:flex-start;gap:12px;overflow-x:auto;overscroll-behavior-x:contain;scroll-snap-type:x proximity;scrollbar-width:thin;scrollbar-color:#ffffff55 transparent}
      .experience-tab{flex:0 0 118px;min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;gap:6px;padding:7px 7px 8px;border:2px solid transparent;border-radius:17px;background:#fffdf5;color:#21271f;text-decoration:none;text-align:center;scroll-snap-align:start;box-shadow:0 4px 12px #08251f35;transition:transform .18s ease,box-shadow .18s ease,border-color .18s ease}
      .experience-tab:hover{transform:translateY(-3px);box-shadow:0 8px 18px #08251f55}.experience-tab.is-active{border-color:var(--secondary-active,#e3bd68);background:#fff8e7;box-shadow:0 0 0 2px #17483f,0 0 0 4px var(--secondary-active,#e3bd68)}
      .experience-tab-art{width:100%;height:57px;display:grid;place-items:center;border-radius:12px;overflow:hidden;color:#315443}.experience-tab-art img{width:100%;height:100%;object-fit:cover}.experience-tab-copy{display:grid;gap:2px;width:100%;line-height:1.1}.experience-tab-copy strong{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font:700 .76rem 'DM Sans',sans-serif}.experience-tab-copy small{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#776d5e;font:500 .59rem 'DM Sans',sans-serif}
      .experience-switcher-home{position:relative;top:auto;z-index:2;width:min(100%,1500px);min-height:112px;margin:8px auto 0;padding:10px 18px;border-radius:18px}
      .experience-switcher-home .experience-switcher-track{justify-content:flex-start}
      @media(min-width:1250px){.experience-switcher-track{justify-content:center}}
      @media(max-width:600px){.experience-switcher{min-height:102px;padding:8px 10px}.experience-switcher-track{min-height:84px;gap:8px}.experience-tab{flex-basis:98px;padding:6px;border-radius:14px}.experience-tab-art{height:48px}.experience-tab-art svg{width:28px;height:28px}.experience-tab-copy strong{font-size:.69rem}.experience-tab-copy small{font-size:.55rem}.experience-switcher-home{border-radius:14px;margin-top:2px}}
    `}</style>
  </nav>;
}
