import WebMCPProvider from "./alia/WebMCPProvider.jsx";
import { BrowserRouter, Routes, Route, Link, useLocation } from "react-router-dom";
import { Component, lazy, Suspense, useEffect, useState } from "react";
import { Sparkles, X } from "lucide-react";

// ── Contexts ──────────────────────────────────────────────────────
import { AuthProvider } from "./context/AuthContext.jsx";
import { CartProvider } from "./context/CartContext.jsx";
import { CityProvider } from "./context/CityContext.jsx";

// ── Layout ────────────────────────────────────────────────────────
import Layout from "./components/layout/Layout.jsx";

// ── Pages ─────────────────────────────────────────────────────────
import Home from "./components/pages/HomeExperience.jsx";
import Shop from "./components/pages/Shop.jsx";
import ProductDetail from "./components/pages/ProductDetail.jsx";
import Cart from "./components/pages/Cart.jsx";
import { Login, Register } from "./components/pages/AuthPages.jsx";
import { MyAccount, MyOrders } from "./components/pages/AccountPages.jsx";
import { About, Contact, FAQs, Legal } from "./components/pages/StaticPages.jsx";
import { NotFound } from "./components/ui/Shared.jsx";
import { MarketplaceHome, ListingDetail, SellerHub } from "./components/pages/Marketplace.jsx";
import Ecosystem from "./components/pages/Ecosystem.jsx";
import PartnerWithUs from "./components/pages/PartnerWithUs.jsx";
import PermissionCenter from "./components/ui/PermissionCenter.jsx";
import Navbar from "./components/layout/Navbar.jsx";
import Footer from "./components/layout/Footer.jsx";
import PageRenderer from "./components/pages/PageRenderer.jsx";
import SavinexaRedirect from "./components/pages/SavinexaRedirect.jsx";
import Tools from "./components/pages/Tools.jsx";
import MallExperience from "./components/pages/MallExperience.jsx";
import EngagementPrompts from "./components/ui/EngagementPrompts.jsx";
import AudienceTracker from "./components/ui/AudienceTracker.jsx";
import PersonalizationExperience from "./components/ui/PersonalizationExperience.jsx";
import DeveloperZone from "./components/pages/DeveloperZone.jsx";
import ChecklistEditor from "./components/pages/ChecklistEditor.jsx";
import GrowthLivings from "./components/pages/GrowthLivings.jsx";
import ExplorerLanding from "./components/pages/ExplorerLanding.jsx";
import PortfolioBuilder from "./components/pages/PortfolioBuilder.jsx";
import Development from "./components/pages/Development.jsx";
import Games from "./components/pages/Games.jsx";
import LivingsAI from "./components/pages/LivingsAI.jsx";
import CareerGrowth from "./components/pages/CareerGrowth.jsx";
import AutomationHub from "./components/pages/AutomationHub.jsx";
import SkillUp from "./components/pages/SkillUp.jsx";
import Earn from "./components/pages/Earn.jsx";
import Wallet from "./components/pages/Wallet.jsx";
import Transport from "./components/pages/Transport.jsx";
import ModuleProductRoute from "./components/pages/ModuleProductRoute.jsx";
import DeveloperDashboard from "./components/pages/DeveloperDashboard.jsx";
import BuildHub from "./components/pages/BuildHub.jsx";
import LivingProperties from "./components/pages/LivingProperties.jsx";
import SavitriSavinexa from "./components/pages/SavitriSavinexa.jsx";
import SavitriReels from "./components/pages/SavitriReels.jsx";
import HitMacharPage from "./components/pages/HitMacharPage.jsx";
import MyCRM from "./components/pages/MyCRM.jsx";
import BusinessCRM, { PublicCareerSite, PublicCRMForm } from "./components/pages/BusinessCRM.jsx";
import SitePageCanvas from "./components/layout/SitePageCanvas.jsx";
import { useSiteConfig } from "./context/SiteConfigContext.jsx";
const ModiDash = lazy(() => import("./components/pages/ModiDash.jsx"));
const MediaDownloader = lazy(() => import("./components/pages/MediaDownloader.jsx"));
const ArchanaPortfolio = lazy(() => import("./portfolio/archana/App.tsx"));

class HomeGuard extends Component {
  constructor(props) { super(props); this.state = { failed: false }; }
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(error) { console.error("Homepage rendering failed", error); }
  render() {
    if (this.state.failed) return <HomeRecovery />;
    return this.props.children;
  }
}

function HomeRecovery() {
  const { homepage } = useSiteConfig();
  return <main role="alert" className="sl-home-recovery sl-home-recovery-error"><span>HOMEPAGE CONTENT</span><h1>{homepage?.title || "Homepage temporarily unavailable"}</h1><p>The homepage could not be rendered. Your Site Studio settings are still saved. Reload the page or check the browser console for the rendering error.</p><div>{homepage?.primaryLabel && <Link to={homepage.primaryUrl || "/mall"}>{homepage.primaryLabel}</Link>}<button type="button" onClick={() => window.location.reload()}>Reload homepage</button></div></main>;
}

function AppShell() {
  const { pathname } = useLocation();
  const siteConfig = useSiteConfig();
  const hiddenElements = siteConfig.interactions?.hideTemplateElements || [];
  const isHitMachar = pathname === "/games/hit-machar";
  const isImmersiveGame = isHitMachar || pathname === "/games/modi-dash";
  const isDeveloperWorkspace = pathname === "/tools/developer-zone";
  const isArchanaPortfolio = pathname === "/portfolio/archana" || pathname.startsWith("/portfolio/archana/");
  const showLivingsAILauncher = !isImmersiveGame && !isDeveloperWorkspace && !isArchanaPortfolio && pathname !== "/" && pathname !== "/livings-ai" && !pathname.startsWith("/login") && !pathname.startsWith("/register") && !pathname.startsWith("/tools/developer-zone/checklist");
  const [permissionOpen, setPermissionOpen] = useState(false);
  const [privacyLauncherVisible, setPrivacyLauncherVisible] = useState(
    () => localStorage.getItem("savitri-hide-privacy-launcher") !== "true"
  );

  useEffect(() => {
    if ("serviceWorker" in navigator && window.isSecureContext) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, []);

  const hidePrivacyLauncher = () => {
    localStorage.setItem("savitri-hide-privacy-launcher", "true");
    setPrivacyLauncherVisible(false);
  };

  return (
    <>
      <WebMCPProvider />
      <Routes>
        <Route element={<Layout onOpenPermissions={() => setPermissionOpen(true)} />}>
          <Route index element={<HomeGuard><Home /></HomeGuard>} />
          <Route path="portfolio/archana/*" element={<Suspense fallback={<p>Loading portfolio…</p>}><ArchanaPortfolio /></Suspense>} />
          <Route path="mall" element={<MallExperience />} />
          <Route path="living" element={<LivingProperties />} />
          <Route path="savitri-savinexa" element={<SavitriSavinexa />} />
          <Route path="shop" element={<Shop />} />
          <Route path="product/:id" element={<ProductDetail />} />
          <Route path="cart" element={<Cart />} />
          <Route path="about" element={<About />} />
          <Route path="contact" element={<Contact />} />
          <Route path="faqs" element={<FAQs />} />
          <Route path="legal" element={<Legal />} />
          <Route path="account" element={<MyAccount />} />
          <Route path="my-crm" element={<MyCRM />} />
          <Route path="business-crm" element={<BusinessCRM />} />
          <Route path="careers/:slug" element={<PublicCareerSite />} />
          <Route path="apply-form/:id" element={<PublicCRMForm />} />
          <Route path="account/orders" element={<MyOrders />} />
          <Route path="account/wallet" element={<Wallet />} />
          <Route path="skillup" element={<SkillUp />} />
          <Route path="transport" element={<Transport />} />
          <Route path="earn" element={<Earn />} />
          <Route path="marketplace" element={<MarketplaceHome />} />
          <Route path="explorer" element={<ExplorerLanding />} />
          <Route path="portfolio-builder" element={<PortfolioBuilder />} />
          <Route path="development" element={<Development />} />
          <Route path="buildhub" element={<BuildHub />} />
          <Route path="games" element={<Games />} />
          <Route path="games/hit-machar" element={<HitMacharPage />} />
          <Route path="games/modi-dash" element={<Suspense fallback={<main style={{ minHeight: "100dvh", display: "grid", placeItems: "center", background: "#7bc7e7", color: "#fff", fontWeight: 800 }}>Loading Modi Dash…</main>}><ModiDash /></Suspense>} />
          <Route path="reels" element={<SavitriReels />} />
          <Route path="media-downloader" element={<Suspense fallback={<main className="sl-check-app"><div className="sl-check-loading">Opening Media Downloader…</div></main>}><MediaDownloader /></Suspense>} />
          <Route path="developer" element={<DeveloperDashboard />} />
          <Route path="livings-ai" element={<LivingsAI />} />
          <Route path="marketplace/listing/:id" element={<ListingDetail />} />
          <Route path="marketplace/sell" element={<SellerHub />} />
          <Route path="savinexa/*" element={<SavinexaRedirect />} />
          <Route path="ecosystem" element={<Ecosystem />} />
          <Route path="growth-livings" element={<GrowthLivings />} />
          <Route path="career-growth" element={<CareerGrowth />} />
          <Route path="automation" element={<AutomationHub />} />
          <Route path="tools" element={<Tools />} />
          <Route path="tools/developer-zone" element={<DeveloperZone />} />
          <Route path="tools/developer-zone/checklist/:templateId" element={<ChecklistEditor />} />
          <Route path=":section/:productId" element={<ModuleProductRoute internalEntries={{ "portfolio-builder": PortfolioBuilder, games: Games, "developer-zone": DeveloperZone, "media-downloader": MediaDownloader }} />} />
          <Route path="partner-with-us" element={<PartnerWithUs />} />
          <Route path="*" element={<NotFound />} />
        </Route>

        <Route path="login" element={<SitePageCanvas><Login /></SitePageCanvas>} />
        <Route path="register" element={<SitePageCanvas><Register /></SitePageCanvas>} />
        <Route path="p/:slug" element={<SitePageCanvas><PageRenderer Navbar={Navbar} Footer={Footer} /></SitePageCanvas>} />
      </Routes>

      {showLivingsAILauncher && !hiddenElements.includes("ai-launcher") && <Link to="/livings-ai" state={{ from: pathname }} aria-label="Open ALIA" style={{ position:"fixed", right:18, bottom:"calc(150px + env(safe-area-inset-bottom,0px))", zIndex:80, display:"flex", alignItems:"center", gap:8, minHeight:44, padding:"0 15px", border:"1px solid rgba(244,206,124,.55)", borderRadius:999, background:"linear-gradient(135deg,#315443,#1a3c34)", boxShadow:"0 12px 28px rgba(26,60,52,.28)", color:"white", textDecoration:"none", fontSize:13, fontWeight:700 }}><Sparkles size={16} color="#f4ce7c"/>Talk to ALIA</Link>}

      {privacyLauncherVisible && !isImmersiveGame && !isDeveloperWorkspace && !isArchanaPortfolio && !hiddenElements.includes("privacy-launcher") && (
        <div style={{ position: "fixed", right: 18, bottom: "calc(88px + env(safe-area-inset-bottom,0px))", zIndex: 1000 }}>
          <button
            type="button"
            onClick={() => setPermissionOpen(true)}
            style={{
              background: "#1a3c34",
              color: "white",
              border: "none",
              borderRadius: 999,
              padding: "0.72rem 1rem",
              fontSize: "0.75rem",
              fontWeight: 600,
              boxShadow: "0 18px 40px rgba(26,60,52,0.2)",
              cursor: "pointer",
            }}
          >
            Privacy & Permissions
          </button>
          <button
            type="button"
            onClick={hidePrivacyLauncher}
            aria-label="Hide Privacy & Permissions button"
            title="Hide Privacy & Permissions button"
            style={{
              position: "absolute",
              top: -8,
              right: -8,
              width: 24,
              height: 24,
              border: "1px solid rgba(255,255,255,0.85)",
              borderRadius: "50%",
              background: "#fffaf3",
              color: "#1a3c34",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              boxShadow: "0 2px 8px rgba(0,0,0,0.2)",
              cursor: "pointer",
            }}
          >
            <X size={14} />
          </button>
        </div>
      )}

      <PermissionCenter open={permissionOpen} onClose={() => setPermissionOpen(false)} />
      <AudienceTracker />
      {!isDeveloperWorkspace && !isArchanaPortfolio && <PersonalizationExperience showRecommendations={pathname === "/"} />}
      {!isArchanaPortfolio && <EngagementPrompts />}
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <CityProvider>
          <CartProvider>
            <AppShell />
          </CartProvider>
        </CityProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

