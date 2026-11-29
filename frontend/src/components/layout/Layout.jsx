import { Outlet, useLocation } from "react-router-dom";
import { useEffect } from "react";
import Navbar from "./Navbar.jsx";
import Footer from "./Footer.jsx";
import ExperienceSwitcher from "./ExperienceSwitcher.jsx";
import BottomNavigation from "./BottomNavigation.jsx";

export default function Layout({ onOpenPermissions }) {
  const { pathname, hash } = useLocation();
  const isReels = pathname === "/reels";
  const isHitMachar = pathname === "/games/hit-machar";
  useEffect(() => { if (!hash) window.scrollTo({ top:0, behavior:"instant" }); }, [pathname, hash]);
  if (pathname === "/portfolio-builder") return <Outlet />;
  return (
    <div style={{ minHeight:"100vh", display:"flex", flexDirection:"column" }}>
      {!isReels && !isHitMachar && <Navbar />}
      {pathname !== "/" && !isReels && !isHitMachar && <ExperienceSwitcher />}
      <main style={{ flex:1, paddingTop:0, paddingBottom:isReels || isHitMachar ? 0 : "calc(86px + env(safe-area-inset-bottom,0px))" }}><Outlet /></main>
      {!isReels && !isHitMachar && <Footer onOpenPermissions={onOpenPermissions} />}
      <BottomNavigation hidden={isReels || isHitMachar} />
    </div>
  );
}
