import { Outlet, useLocation } from "react-router-dom";
import { Suspense } from "react";
import { useEffect } from "react";
import Navbar from "./Navbar.jsx";
import Footer from "./Footer.jsx";
import BottomNavigation from "./BottomNavigation.jsx";
import SitePageCanvas from "./SitePageCanvas.jsx";
import { useSiteConfig } from "../../context/SiteConfigContext.jsx";
import SavitriLoadingEngine from "../ui/SavitriLoadingEngine.jsx";

export default function Layout({ onOpenPermissions }) {
  const { pathname, hash } = useLocation();
  const { chrome } = useSiteConfig();
  const primary = chrome?.primaryNav || {};
  const headerSpace = primary.enabled === false || pathname === "/reels" || pathname === "/games/hit-machar" || pathname === "/games/modi-dash" ? 0 :
    (Number(primary.height) || 64) + (Number(primary.topOffset) || 0);
  const isReels = pathname === "/reels";
  const isHitMachar = pathname === "/games/hit-machar";
  const isImmersiveGame = isHitMachar || pathname === "/games/modi-dash";
  useEffect(() => { if (!hash) window.scrollTo({ top:0, behavior:"instant" }); }, [pathname, hash]);
  if (pathname === "/portfolio/archana" || pathname.startsWith("/portfolio/archana/")) return <Outlet />;
  if (["/portfolio-builder", "/tools/developer-zone"].includes(pathname)) return <SitePageCanvas><Outlet /></SitePageCanvas>;
  return (
    <div style={{ minHeight:"100vh", display:"flex", flexDirection:"column" }}>
      {!isReels && !isImmersiveGame && <Navbar />}
      <main style={{ flex:"0 0 auto", paddingTop:headerSpace }}><Suspense fallback={<SavitriLoadingEngine variant="cinematic" context="your next destination"/>}><SitePageCanvas><Outlet /></SitePageCanvas></Suspense></main>
      {!isReels && !isImmersiveGame && <Footer onOpenPermissions={onOpenPermissions} />}
      <BottomNavigation hidden={isReels || isImmersiveGame} />
    </div>
  );
}
