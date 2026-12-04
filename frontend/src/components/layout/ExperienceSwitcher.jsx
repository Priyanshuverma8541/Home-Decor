import { NavLink, useLocation } from "react-router-dom";
import { BriefcaseBusiness, Compass, Code2, Gem, Gamepad2, Hammer, BookOpen, Coins, Bus, ContactRound, Workflow } from "lucide-react";
import { useAuth } from "../../context/AuthContext.jsx";
import { useSiteConfig } from "../../context/SiteConfigContext.jsx";

const iconMap = { gem: Gem, compass: Compass, briefcase: BriefcaseBusiness, gamepad: Gamepad2, code: Code2, hammer: Hammer, book: BookOpen, coins: Coins, bus: Bus, workflow: Workflow, contact: ContactRound };

export default function ExperienceSwitcher({ hidden = false, homepage = false }) {
  const { pathname } = useLocation();
  const { user } = useAuth();
  const config = useSiteConfig();
  const tabs = (config.secondaryNav || []).filter((item) => item.enabled !== false).map((item) => ({ ...item, Icon: iconMap[item.icon] || Gamepad2, title: item.label }));
  const showPersonalCRM = Boolean(user);
  if (hidden) return null;
  return <nav className={`experience-switcher${homepage ? " experience-switcher-home" : ""}`} aria-label="Savitri Livings experiences">
    {tabs.map(({ label, description, to, Icon, title }) => {
      const tabClass = `experience-tab experience-tab-${label.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "")}`;
      const className = ({ isActive } = {}) => `${tabClass}${(isActive || (to === "/shop" && (pathname === "/" || pathname.startsWith("/product/")))) ? " is-active" : ""}`;
      const content = <>{item.image ? <img className="experience-tab-image" src={item.image} alt="" loading="lazy"/> : <Icon aria-hidden="true" size={homepage ? 24 : 16} />}<span>{label}<small>{description}</small></span></>;
      return <NavLink key={`${to}-${label}`} to={to} title={title} className={className}>{content}</NavLink>;
    })}
    <NavLink to="/career-growth" title="Explore the public Career Growth directory" className={({ isActive }) => `experience-tab experience-tab-career${isActive ? " is-active" : ""}`}>
      <BriefcaseBusiness aria-hidden="true" size={homepage ? 24 : 16} /><span>Career Growth<small>{homepage ? "Explore roles & companies" : "Talent & employers"}</small></span>
    </NavLink>
    <NavLink to="/automation" title="Explore Automation & Integration" className={({ isActive }) => `experience-tab experience-tab-automation${isActive ? " is-active" : ""}`}>
      <Workflow aria-hidden="true" size={homepage ? 24 : 16} /><span>Automation &amp; Integration<small>{homepage ? "Livings Agent & MCP" : "Agent & integrations"}</small></span>
    </NavLink>
    {showPersonalCRM && <NavLink to="/my-crm" title="Open your private My CRM workspace" className={({ isActive }) => `experience-tab experience-tab-crm${isActive ? " is-active" : ""}`}>
      <ContactRound aria-hidden="true" size={homepage ? 24 : 16} /><span>My CRM<small>{homepage ? "Your private workspace" : "Contacts & follow-ups"}</small></span>
    </NavLink>}
    <NavLink to="/development" title="Explore Savitri Livings development tools" className={({ isActive }) => `experience-tab experience-tab-development${isActive ? " is-active" : ""}`}>
      <Code2 aria-hidden="true" size={homepage ? 24 : 16} /><span>Development<small>{homepage ? "Build and grow" : "Tools & platforms"}</small></span>
    </NavLink>
    <NavLink className={({ isActive }) => `experience-tab experience-tab-build${isActive ? " is-active" : ""}`} to="/buildhub" title="Explore BuildHub inside Savitri Livings">
      <Hammer aria-hidden="true" size={homepage ? 24 : 16} /><span>BuildHub<small>Build something</small></span>
    </NavLink>
    <NavLink to="/games" title="Play Savitri Livings games" className={({ isActive }) => `experience-tab experience-tab-games${isActive ? " is-active" : ""}`}>
      <Gamepad2 aria-hidden="true" size={homepage ? 24 : 16} /><span>Games<small>Play & unwind</small></span>
    </NavLink>
    <NavLink to="/skillup" title="Learn, publish and build with SkillUp" className={({ isActive }) => `experience-tab experience-tab-skillup${isActive ? " is-active" : ""}`}>
      <BookOpen aria-hidden="true" size={homepage ? 24 : 16} /><span>SkillUp<small>Learn & create</small></span>
    </NavLink>
    <NavLink to="/earn" title="Explore ways to earn in Savitri Livings" className={({ isActive }) => `experience-tab experience-tab-earn${isActive ? " is-active" : ""}`}>
      <Coins aria-hidden="true" size={homepage ? 24 : 16} /><span>Earn<small>Rewards & opportunities</small></span>
    </NavLink>
    <style>{`
      .experience-switcher{position:sticky;top:64px;z-index:90;display:flex;align-items:center;justify-content:center;gap:5px;min-height:52px;margin-top:64px;padding:5px max(12px,env(safe-area-inset-left)) 5px max(12px,env(safe-area-inset-right));overflow-x:auto;scrollbar-width:none;background:#fffdf9;border-bottom:1px solid rgba(99,71,42,.1);white-space:nowrap}
      .experience-switcher::-webkit-scrollbar{display:none}.experience-tab{display:inline-flex;flex:0 0 auto;align-items:center;justify-content:center;gap:7px;min-height:38px;padding:0 13px;border:1px solid transparent;border-radius:999px;background:transparent;color:#705c43;text-decoration:none;font:600 .78rem 'DM Sans',sans-serif;transition:background .2s,color .2s,border-color .2s}
      .experience-tab-image{width:24px;height:24px;object-fit:cover;border-radius:7px;flex:0 0 auto}.experience-tab:hover{background:#f6f0e7;color:#483522}.experience-tab.is-active{background:#3e3028;color:#fff8ed}.experience-tab.is-active svg{color:#e4c58f}.experience-tab.is-unavailable{opacity:.72;cursor:not-allowed}.experience-tab small{display:block;margin-top:3px;font-size:.58rem;font-weight:500;color:#947c5f}
      .experience-switcher-home{position:relative;top:auto;z-index:2;display:grid;grid-template-columns:repeat(auto-fit,minmax(135px,1fr));gap:10px;max-width:1280px;min-height:0;margin:0 auto;padding:14px clamp(14px,3vw,28px) 16px;border:0;background:transparent;overflow:visible;white-space:normal}
      .experience-switcher-home .experience-tab{min-height:92px;flex-direction:column;gap:7px;padding:12px 8px;border:1px solid transparent;border-radius:18px;white-space:normal;text-align:center;font-size:.82rem;box-shadow:0 5px 18px rgba(62,44,25,.06)}
      .experience-switcher-home .experience-tab-image{width:100%;height:42px;border-radius:10px}.experience-switcher-home .experience-tab>span{line-height:1.15}.experience-switcher-home .experience-tab small{margin-top:4px;font-size:.67rem;color:inherit;opacity:.78}
      .experience-switcher-home .experience-tab-shop{background:#f6e3bf;color:#644017;border-color:#e0bd7b}.experience-switcher-home .experience-tab-shop.is-active{background:#f2d39b;color:#4b2d12}.experience-switcher-home .experience-tab-career{background:#e5eee8;color:#315b48;border-color:#cbdccc}.experience-switcher-home .experience-tab-crm{background:#e8eaf7;color:#404b7a;border-color:#d6daef}
      .experience-switcher-home .experience-tab-automation{background:#f1e8d6;color:#74572d;border-color:#e4d6b8}
      .experience-switcher-home .experience-tab:nth-child(2){background:#e6eee2;color:#355a3d}.experience-switcher-home .experience-tab-development{background:#e5e9fa;color:#374c81}.experience-switcher-home .experience-tab-build{background:#f5e5d4;color:#754b25}.experience-switcher-home .experience-tab-games{background:#f3e8ed;color:#77435a}.experience-switcher-home .experience-tab-transport{background:#e3f0e8;color:#286247;border-color:#cde3d3}
      .experience-switcher-home .experience-tab-skillup{background:#e7e8fa;color:#45467d;border-color:#d7d8f0}.experience-switcher-home .experience-tab-earn{background:#e3f0e8;color:#286247;border-color:#cde3d3}
      @media(max-width:520px){.experience-switcher{justify-content:flex-start;gap:2px;padding-inline:8px}.experience-tab{gap:5px;padding:0 10px;font-size:.7rem}.experience-switcher:not(.experience-switcher-home) .experience-tab small{display:none}.experience-switcher-home{grid-template-columns:repeat(3,minmax(0,1fr));gap:7px;padding-inline:14px}.experience-switcher-home .experience-tab{min-height:82px;padding:9px 5px;border-radius:15px;font-size:.67rem}.experience-switcher-home .experience-tab svg{width:22px;height:22px}.experience-switcher-home .experience-tab small{font-size:.56rem}}
      @media(max-width:360px){.experience-switcher-home{gap:5px;padding-inline:10px}.experience-switcher-home .experience-tab{min-height:78px;font-size:.61rem}}
    `}</style>
  </nav>;
}


