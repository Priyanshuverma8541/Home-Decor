import { Outlet, useLocation } from "react-router-dom";
import { useEffect } from "react";
import Navbar from "./Navbar.jsx";
import Footer from "./Footer.jsx";
import ExperienceSwitcher from "./ExperienceSwitcher.jsx";
import BottomNavigation from "./BottomNavigation.jsx";

export default function Layout({ onOpenPermissions }) {
  const { pathname, hash } = useLocation();
  const isReels = pathname === "/reels";
  useEffect(() => { if (!hash) window.scrollTo({ top:0, behavior:"instant" }); }, [pathname, hash]);
  if (pathname === "/portfolio-builder") return <Outlet />;
  return (
    <div style={{ minHeight:"100vh", display:"flex", flexDirection:"column" }}>
      {!isReels && <Navbar />}
      {pathname !== "/" && !isReels && <ExperienceSwitcher />}
      <main style={{ flex:1, paddingTop:pathname === "/" || isReels ? 0 : 0, paddingBottom:isReels ? 0 : "calc(86px + env(safe-area-inset-bottom,0px))" }}><Outlet /></main>
      {!isReels && <Footer onOpenPermissions={onOpenPermissions} />}
      <BottomNavigation hidden={isReels} />
    </div>
  );
}
