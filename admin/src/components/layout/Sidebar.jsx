import { NavLink, Link, useNavigate, useLocation } from "react-router-dom";
import { Activity, BarChart2, Bot, Blocks, BookOpen, BriefcaseBusiness, ClipboardList, Compass, ContactRound, ExternalLink, FileSpreadsheet, FileText, Gamepad2, Hammer, KeyRound, LayoutDashboard, Leaf, LogOut, Package, Paintbrush, ShieldCheck, ShoppingBag, Store, TrendingUp, UserCheck, Users, WalletCards, Workflow, Settings, Search, Building2, UserCog, Radar } from "lucide-react";
import { useAuth } from "../../context/AuthContext.jsx";
import { hasAdminPathAccess } from "../../auth/access.js";
import "./Sidebar.css";

const GROUPS = [
  { title: "Storefront", hint: "Commerce", Icon: Store, links: [
    { to: "/", Icon: LayoutDashboard, label: "Dashboard", end: true },
    { to: "/orders", Icon: ShoppingBag, label: "Orders" },
    { to: "/products", Icon: Package, label: "Products" },
    { to: "/shops", Icon: Building2, label: "Shops & Thikana" },
    { to: "/marketplace", Icon: Store, label: "Marketplace" },
  ] },
  { title: "SaviNexa", hint: "Talent & site", Icon: BriefcaseBusiness, links: [
    { to: "/savinexa", Icon: UserCheck, label: "SaviNexa Talent" },
    { to: "/savinexa/website", Icon: Paintbrush, label: "SaviNexa Website" },
  ] },
  { title: "Games", hint: "Arcade", Icon: Gamepad2, links: [
    { href: "https://home-decor-n2z6.vercel.app/arcade", Icon: Gamepad2, label: "Arcade Studio", external: true },
    { to: "/arcade", Icon: Settings, label: "Arcade admin controls", end: true },
    { to: "/arcade/modi-dash", Icon: Gamepad2, label: "Modi Dash settings" },
  ] },
  { title: "Platform", hint: "Apps & modules", Icon: Blocks, links: [
    { to: "/platform", Icon: KeyRound, label: "Platform Apps & Keys" },
    { to: "/modules", Icon: Blocks, label: "Product & Module Management" },
  ] },
  { title: "ALIA", hint: "Agent control", Icon: Bot, links: [
    { to: "/agent", Icon: Bot, label: "AGENT · ALIA" },
    { to: "/alia-operations", Icon: Workflow, label: "ALIA Operations", adminOnly: true },
  ] },
  { title: "Savitri Intelligence", hint: "Maps & investigations", Icon: Radar, links: [
    { to: "/intelligence", Icon: Radar, label: "Intelligence Map" },
  ] },
  { title: "Growth & community", hint: "People & discovery", Icon: TrendingUp, links: [
    { to: "/explorer", Icon: Compass, label: "Savitri Explorer" },
    { to: "/explorer/hr-crm", Icon: ContactRound, label: "HR Networking CRM" },
    { to: "/career-growth", Icon: BriefcaseBusiness, label: "Career Growth" },
    { to: "/skillup-earn", Icon: WalletCards, label: "SkillUp, Earn & Wallet" },
    { to: "/growth-livings", Icon: TrendingUp, label: "Growth Livings" },
    { to: "/buildhub", Icon: Hammer, label: "BuildHub" },
    { to: "/business-opportunities", Icon: UserCheck, label: "Opportunities" },
  ] },
  { title: "Content & experience", hint: "Sites & campaigns", Icon: Paintbrush, links: [
    { to: "/archana-portfolio", Icon: Building2, label: "Archana Portfolio" },
    { to: "/site-studio", Icon: Paintbrush, label: "Site Studio" },
    { to: "/pages", Icon: FileText, label: "Savitri Pages" },
    { to: "/client-stores", Icon: Building2, label: "Client Stores" },
    { to: "/marketing", Icon: Activity, label: "Marketing" },
    { to: "/campaigns", Icon: Workflow, label: "Campaigns" },
    { to: "/analytics", Icon: BarChart2, label: "Analytics" },
  ] },
  { title: "Operations & access", hint: "Data & settings", Icon: ShieldCheck, links: [
    { to: "/business-crm", Icon: Building2, label: "Business CRM management", adminOnly: true },
    { to: "/users-data", Icon: Users, label: "Users Data" },
    { to: "/crm", Icon: ContactRound, label: "CRM" },
    { to: "/audience", Icon: Search, label: "Audience" },
    { to: "/privacy", Icon: ShieldCheck, label: "Privacy Data" },
    { to: "/developer-zone/checklists", Icon: FileSpreadsheet, label: "SFMC Checklists" },
    { to: "/livings-ai", Icon: BookOpen, label: "Knowledge Centre" },
    { to: "/settings", Icon: Settings, label: "Settings" },
    { to: "/team-access", Icon: UserCog, label: "Developer access", adminOnly: true },
  ] },
];

export default function Sidebar({ onClose }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const handleLogout = () => { logout(); navigate("/login"); };
  return <div className="admin-sidebar">
    <div className="admin-sidebar-brand">
      <Link to="/" onClick={onClose} className="admin-brand-link">
        <span className="admin-brand-mark"><Leaf size={17}/></span>
        <span className="admin-brand-copy"><b>Savitri Livings</b><small>ADMIN CONTROL DECK</small></span>
      </Link>
    </div>
    <div className="admin-sidebar-user"><div className="admin-user-avatar">{user?.fullName?.[0] || "S"}</div><span><b>{user?.fullName || "Admin"}</b><small>{user?.phone || user?.email}</small></span><span className="admin-user-online" title="Signed in"/></div>
    <nav className="admin-sidebar-nav" aria-label="Admin sections">
      {(user?.role === "admin" || hasAdminPathAccess(user, "/development-desk")) && <NavLink to="/development-desk" onClick={onClose} className={({ isActive }) => `admin-nav-link admin-nav-link-featured${isActive ? " is-active" : ""}`}><ClipboardList size={15}/><span>Development Desk</span></NavLink>}
      {GROUPS.map((group) => {
        const links = group.links.filter((link) => user?.role === "admin" || (!link.adminOnly && link.to && hasAdminPathAccess(user, link.to)));
        if (!links.length) return null;
        const active = links.some((link) => link.to === "/" ? pathname === "/" : link.to && (pathname === link.to || pathname.startsWith(`${link.to}/`)));
        return <details className="admin-nav-group" key={group.title} open={active || undefined}>
          <summary><span className="admin-group-icon"><group.Icon size={14}/></span><span className="admin-group-title">{group.title}<small>{group.hint}</small></span><span className="admin-group-chevron"/></summary>
          <div className="admin-nav-links">{links.map(({ to, href, Icon, label, end, external }) => external ? <a key={href} href={href} target="_blank" rel="noopener noreferrer" className="admin-nav-link" onClick={onClose}><Icon size={15}/><span>{label}</span><ExternalLink className="admin-external-icon" size={12}/></a> : <NavLink key={to} to={to} end={end} onClick={onClose} className={({ isActive }) => `admin-nav-link${isActive ? " is-active" : ""}`}><Icon size={15}/><span>{label}</span></NavLink>)}</div>
        </details>;
      })}
    </nav>
    <div className="admin-sidebar-footer"><button onClick={handleLogout}><LogOut size={15}/>Sign out</button><small>Designed for Savitri Livings</small></div>
  </div>;
}
