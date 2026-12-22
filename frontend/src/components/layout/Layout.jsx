import { Outlet, useLocation } from "react-router-dom";
import { useEffect } from "react";
import Navbar from "./Navbar.jsx";
import Footer from "./Footer.jsx";
import ExperienceSwitcher from "./ExperienceSwitcher.jsx";
import BottomNavigation from "./BottomNavigation.jsx";
import SitePageCanvas from "./SitePageCanvas.jsx";

export default function Layout({ onOpenPermissions }) {
  const { pathname, hash } = useLocation();
  const isReels = pathname === "/reels";
  const isHitMachar = pathname === "/games/hit-machar";
  const isImmersiveGame = isHitMachar || pathname === "/games/modi-dash";
  useEffect(() => { if (!hash) window.scrollTo({ top:0, behavior:"instant" }); }, [pathname, hash]);
  if (pathname === "/portfolio/archana" || pathname.startsWith("/portfolio/archana/")) return <Outlet />;
  if (["/portfolio-builder", "/tools/developer-zone"].includes(pathname)) return <SitePageCanvas><Outlet /></SitePageCanvas>;
  return (
    <div style={{ minHeight:"100vh", display:"flex", flexDirection:"column" }}>
      {!isReels && !isImmersiveGame && <Navbar />}
      {pathname !== "/" && !isReels && !isImmersiveGame && <ExperienceSwitcher />}
      <main style={{ flex:1, paddingTop:0, paddingBottom:isReels || isImmersiveGame ? 0 : "calc(86px + env(safe-area-inset-bottom,0px))" }}><SitePageCanvas><Outlet /></SitePageCanvas></main>
      {!isReels && !isImmersiveGame && <Footer onOpenPermissions={onOpenPermissions} />}
      <BottomNavigation hidden={isReels || isImmersiveGame} />
    </div>
  );
}
