import { useState, useEffect, useRef } from "react";
import { NavLink, Link, useNavigate, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Menu, X, MapPin, ChevronDown, User, LogOut, Package } from "lucide-react";
import { useAuth } from "../../context/AuthContext.jsx";
import { useCity } from "../../context/CityContext.jsx";
import NotificationButton from "../ui/NotificationButton.jsx";
import { useSiteConfig } from "../../context/SiteConfigContext.jsx";
import ExperienceSwitcher from "./ExperienceSwitcher.jsx";


export default function Navbar() {
  const [open,     setOpen]     = useState(false);
  const [userMenu, setUserMenu] = useState(false);
  const [cityMenu, setCityMenu] = useState(false);
  const [ecosystemMenu, setEcosystemMenu] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [destinationsOpen, setDestinationsOpen] = useState(false);
  const { isAuthenticated, user, logout } = useAuth();
  const { city, selectCity, cities } = useCity();
  const siteConfig = useSiteConfig();
  const primary = { background: "#5b3c1d", textColor: "#ffffff", activeColor: "#f4ce7c", borderColor: "#ffffff", height: 64, contentMaxWidth: 1280, horizontalPadding: 16, itemGap: 4, itemPaddingX: 14, fontSize: 14, fontFamily: "DM Sans", radius: 0, logoSize: 34, logoTitle: "Savitri", logoSubtitle: "Livings", logoImage: "/brand/savitri-jewellers-mark.png", showLogo: true, showNotifications: true, sticky: true, ...(siteConfig.chrome?.primaryNav || {}) };
  const NAV = (siteConfig.primaryNav || []).filter((item) => item.enabled !== false);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const userRef = useRef(null);
  const cityRef = useRef(null);
  const ecosystemRef = useRef(null);

  if (primary.enabled === false) return null;

  useEffect(() => { setOpen(false); setUserMenu(false); setCityMenu(false); setEcosystemMenu(false); setDestinationsOpen(false); }, [pathname]);
  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 8);
    window.addEventListener("scroll", fn, { passive:true });
    return () => window.removeEventListener("scroll", fn);
  }, []);
  useEffect(() => {
    const fn = (e) => {
      if (userRef.current && !userRef.current.contains(e.target)) setUserMenu(false);
      if (cityRef.current && !cityRef.current.contains(e.target)) setCityMenu(false);
      if (ecosystemRef.current && !ecosystemRef.current.contains(e.target)) setEcosystemMenu(false);
    };
    document.addEventListener("mousedown", fn);
    return () => document.removeEventListener("mousedown", fn);
  }, []);
  useEffect(() => { document.body.style.overflow = open ? "hidden" : ""; return () => { document.body.style.overflow = ""; }; }, [open]);

  const handleLogout = () => { logout(); navigate("/"); };

  return (
    <>
      <header
        onPointerEnter={(e) => { if (e.pointerType === "mouse" && window.matchMedia("(min-width: 768px)").matches) setDestinationsOpen(true); }}
        onPointerLeave={(e) => { if (e.pointerType === "mouse" && !(e.currentTarget.contains(document.activeElement) && document.activeElement?.matches(":focus-visible"))) setDestinationsOpen(false); }}
        onFocusCapture={(e) => { if (e.target.matches(":focus-visible")) setDestinationsOpen(true); }}
        onBlurCapture={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setDestinationsOpen(false); }}
        onKeyDown={(e) => { if (e.key === "Escape") setDestinationsOpen(false); }}
        style={{
        position:primary.sticky === false ? "absolute" : "fixed", top:`${primary.topOffset || 0}px`, left:0, right:0, zIndex:100, height:`${primary.height}px`,
        // background: scrolled || open ? "rgba(26,60,52,.97)" : "transparent",
        background: primary.background,
        backdropFilter: scrolled ? "blur(14px)" : "none",
        borderBottom: scrolled ? `1px solid ${primary.borderColor}44` : "none",
        transition:"all .3s",
      }}>
        <div style={{ maxWidth:primary.contentMaxWidth, margin:"0 auto", padding:`${primary.paddingTop || 0}px ${primary.horizontalPadding}px ${primary.paddingBottom || 0}px`, boxSizing:"border-box", height:"100%", display:"flex", alignItems:"center", justifyContent:"space-between", gap:primary.itemGap }}>

          {/* Logo */}
          {primary.showLogo !== false && <Link to="/" style={{ display:"flex", alignItems:"center", gap:8, textDecoration:"none", flexShrink:0 }}>
            <div style={{ width:primary.logoSize, height:primary.logoSize, borderRadius:"50%", background:"#f5dfb8", overflow:"hidden", display:"flex", alignItems:"center", justifyContent:"center", boxShadow:"0 4px 16px rgba(26,60,52,.3)" }}>
              {primary.logoImage && <img src={primary.logoImage === "/brand/savitri-jewellers-mark.png" ? "/brand/savitri-mark-120.webp" : primary.logoImage} alt={`${primary.logoTitle} ${primary.logoSubtitle}`} style={{ width:"126%", height:"126%", objectFit:"cover", mixBlendMode:"multiply" }}/>}
            </div>
            <div style={{ lineHeight:1.1 }}>
              <p style={{ fontFamily:"'Cormorant Garamond',serif", fontSize:"1.1rem", fontWeight:600, color:primary.textColor, margin:0 }}>{primary.logoTitle}</p>
              <p style={{ fontFamily:"'Cormorant Garamond',serif", fontSize:"1.1rem", fontWeight:600, color:primary.activeColor, marginTop:-4, marginBottom:0 }}>{primary.logoSubtitle}</p>
            </div>
          </Link>}

          {/* Desktop nav */}
          <nav style={{ display:"none", alignItems:"stretch", height:"100%", gap:primary.itemGap }} className="desk-nav">
            {NAV.map(({ to, label, end }) => (
              label === "Ecosystem" ? (
                <div key={to} ref={ecosystemRef} style={{ position:"relative", display:"flex", alignItems:"stretch" }}>
                  <button type="button" onClick={() => setEcosystemMenu((value) => !value)} aria-haspopup="menu" aria-expanded={ecosystemMenu}
                    style={{ display:"flex", alignItems:"center", gap:5, padding:`0 ${primary.itemPaddingX}px`, fontSize:`${primary.fontSize}px`, fontWeight:500, fontFamily:`'${primary.fontFamily}',sans-serif`, color: pathname === to ? primary.activeColor : primary.textColor, border:0, borderBottom: pathname === to ? `2px solid ${primary.activeColor}` : "2px solid transparent", borderRadius:primary.radius, background:"transparent", cursor:"pointer", transition:"color .2s" }}>
                    {label}<ChevronDown style={{ width:13, height:13, transform:ecosystemMenu ? "rotate(180deg)" : "none", transition:"transform .2s" }}/>
                  </button>
                  <AnimatePresence>
                    {ecosystemMenu && (
                      <motion.div role="menu" initial={{ opacity:0, y:6 }} animate={{ opacity:1, y:0 }} exit={{ opacity:0, y:6 }} transition={{ duration:.15 }}
                        style={{ position:"absolute", left:0, top:"calc(100% + 1px)", width:220, padding:"0.35rem", background:"#5b3c1d", borderRadius:12, border:"1px solid rgba(255,255,255,.12)", boxShadow:"0 12px 40px rgba(0,0,0,.3)", zIndex:200 }}>
                        <NavLink to="/ecosystem" role="menuitem" onClick={() => setEcosystemMenu(false)} style={{ display:"block", padding:"0.65rem 0.75rem", borderRadius:8, color:"rgba(255,255,255,.76)", fontSize:"0.85rem", textDecoration:"none" }}>Ecosystem overview</NavLink>
                        <NavLink to="/buildhub" role="menuitem" onClick={() => setEcosystemMenu(false)}
                          style={{ display:"block", padding:"0.65rem 0.75rem", borderRadius:8, color:"#f4ce7c", fontSize:"0.85rem", fontWeight:600, textDecoration:"none" }}>BuildHub</NavLink>
                        {["Marketing", "Business", "Other Ecosystem Apps"].map((item) => (
                          <button key={item} type="button" role="menuitem" disabled style={{ display:"flex", alignItems:"center", justifyContent:"space-between", width:"100%", padding:"0.65rem 0.75rem", border:0, borderRadius:8, background:"transparent", color:"rgba(255,255,255,.42)", fontSize:"0.85rem", fontFamily:"'DM Sans',sans-serif", textAlign:"left", cursor:"default" }}>
                            {item}<span style={{ fontSize:"0.65rem", color:"rgba(255,255,255,.34)" }}>Coming soon</span>
                          </button>
                        ))}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              ) : (
                <NavLink key={to} to={to} end={end}
                  style={({ isActive }) => ({
                    display:"flex", alignItems:"center", padding:`0 ${primary.itemPaddingX}px`,
                    fontSize:`${primary.fontSize}px`, fontWeight:500, fontFamily:`'${primary.fontFamily}',sans-serif`, textDecoration:"none",
                    color: isActive ? primary.activeColor : primary.textColor,
                    borderBottom: isActive ? `2px solid ${primary.activeColor}` : "2px solid transparent", borderRadius:primary.radius,
                    transition:"color .2s",
                  })}>{label}</NavLink>
              )
            ))}
          </nav>

          {/* Right side */}
          <div style={{ display:"flex", alignItems:"center", gap:6 }}>
            <button type="button" className="mobile-destinations-toggle" aria-label="Savitri destinations" aria-expanded={destinationsOpen} onClick={() => setDestinationsOpen(!destinationsOpen)}><ChevronDown size={19}/></button>
            {primary.showNotifications !== false && <NotificationButton />}
            {/* City selector */}
            <div ref={cityRef} style={{ position:"relative" }} className="desk-nav">
              <button onClick={() => setCityMenu(!cityMenu)}
                style={{ display:"flex", alignItems:"center", gap:4, padding:"0 10px", height:34, borderRadius:20, border:"1px solid rgba(255,255,255,.2)", background:"rgba(255,255,255,.08)", cursor:"pointer", fontSize:"0.8rem", color:"rgba(255,255,255,.8)", fontFamily:"'DM Sans',sans-serif" }}>
                <MapPin style={{ width:12, height:12, color:"#f4ce7c" }}/>{city}<ChevronDown style={{ width:12, height:12 }}/>
              </button>
              <AnimatePresence>
                {cityMenu && (
                  <motion.div initial={{ opacity:0, y:6 }} animate={{ opacity:1, y:0 }} exit={{ opacity:0, y:6 }} transition={{ duration:.15 }}
                    style={{ position:"absolute", right:0, top:"calc(100% + 6px)", width:180, background:"#5b3c1d", borderRadius:12, border:"1px solid rgba(255,255,255,.12)", boxShadow:"0 12px 40px rgba(0,0,0,.3)", overflow:"hidden", zIndex:200 }}>
                    {cities.map(c => (
                      <button key={c.name} onClick={() => { selectCity(c.name); setCityMenu(false); }}
                        style={{ display:"flex", alignItems:"center", justifyContent:"space-between", width:"100%", padding:"0.625rem 1rem", background: city===c.name ? "rgba(48,172,144,.15)" : "transparent", border:"none", cursor: c.active ? "pointer" : "default", color: c.active ? (city===c.name?"#30ac90":"rgba(255,255,255,.75)") : "rgba(255,255,255,.3)", fontSize:"0.85rem", fontFamily:"'DM Sans',sans-serif", textAlign:"left" }}>
                        {c.name}
                        {!c.active && <span style={{ fontSize:"0.6rem", background:"rgba(255,255,255,.1)", padding:"1px 6px", borderRadius:4 }}>Soon</span>}
                        {city===c.name && c.active && <span style={{ width:6, height:6, borderRadius:"50%", background:"#30ac90", display:"inline-block" }}/>}
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* User dropdown — desktop */}
            {isAuthenticated ? (
              <div ref={userRef} style={{ position:"relative" }} className="desk-nav">
                <button onClick={() => setUserMenu(!userMenu)}
                  style={{ display:"flex", alignItems:"center", gap:6, height:36, padding:"0 8px", borderRadius:"9999px", border:"none", background:"transparent", cursor:"pointer" }}>
                  <span style={{ width:28, height:28, borderRadius:"50%", background:"linear-gradient(135deg,#30ac90,#1a3c34)", display:"flex", alignItems:"center", justifyContent:"center", color:"white", fontSize:12, fontWeight:700 }}>
                    {user?.fullName?.[0]}
                  </span>
                  <ChevronDown style={{ width:13, height:13, color:"rgba(255,255,255,.6)", transform: userMenu ? "rotate(180deg)" : "none", transition:"transform .2s" }}/>
                </button>
                <AnimatePresence>
                  {userMenu && (
                    <motion.div initial={{ opacity:0, y:8 }} animate={{ opacity:1, y:0 }} exit={{ opacity:0, y:8 }}
                      style={{ position:"absolute", right:0, top:"calc(100% + 6px)", width:200, background:"white", borderRadius:14, border:"1px solid #e8dfd0", boxShadow:"0 12px 40px rgba(26,20,9,.15)", overflow:"hidden", zIndex:200 }}>
                      <div style={{ padding:"0.75rem 1rem", borderBottom:"1px solid #e8dfd0", background:"#fdf6ee" }}>
                        <p style={{ fontSize:10, color:"#8c7258", textTransform:"uppercase", letterSpacing:"0.1em" }}>Signed in as</p>
                        <p style={{ fontSize:13, fontWeight:500, color:"#1c1409", overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{user?.fullName}</p>
                      </div>
                      {[
                        { to:"/account",        Icon:User,    label:"My Account" },
                        { to:"/account/orders", Icon:Package, label:"My Orders"  },
                      ].map(({ to, Icon, label }) => (
                        <Link key={to} to={to} style={{ display:"flex", alignItems:"center", gap:10, padding:"0.75rem 1rem", fontSize:13, color:"#3a2c1a", textDecoration:"none" }}>
                          <Icon style={{ width:14, height:14, color:"#1a3c34" }}/>{label}
                        </Link>
                      ))}
                      <div style={{ borderTop:"1px solid #e8dfd0" }}>
                        <button onClick={handleLogout} style={{ display:"flex", alignItems:"center", gap:10, width:"100%", padding:"0.75rem 1rem", fontSize:13, color:"#dc2626", background:"transparent", border:"none", cursor:"pointer" }}>
                          <LogOut style={{ width:14, height:14 }}/>Sign Out
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              <div className="desk-nav" style={{ display:"flex", alignItems:"center", gap:8 }}>
                <Link to="/login"    style={{ fontSize:"0.875rem", color:"rgba(255,255,255,.7)", textDecoration:"none", padding:"0 8px" }}>Login</Link>
                <Link to="/register" className="btn-terra" style={{ fontSize:"0.8rem", minHeight:36, padding:"0 1.25rem" }}>Join</Link>
              </div>
            )}

            {/* Hamburger */}
            <button className="mob-only" onClick={() => setOpen(!open)}
              style={{ width:40, height:40, borderRadius:"50%", border:"none", background:`${primary.textColor}22`, cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center", color:primary.textColor }}>
              {open ? <X style={{ width:18, height:18 }}/> : <Menu style={{ width:18, height:18 }}/>}
            </button>
          </div>
        </div>
        {destinationsOpen && <div className="nav-destinations-panel"><ExperienceSwitcher /></div>}
      </header>

      {/* Mobile drawer */}
      <AnimatePresence>
        {open && (
          <>
            <motion.div key="bd" initial={{ opacity:0 }} animate={{ opacity:1 }} exit={{ opacity:0 }}
              onClick={() => setOpen(false)}
              style={{ position:"fixed", inset:0, zIndex:90, background:"rgba(0,0,0,.5)", backdropFilter:"blur(4px)" }}/>
            <motion.div key="dr" initial={{ x:"100%" }} animate={{ x:0 }} exit={{ x:"100%" }}
              transition={{ type:"tween", duration:.26 }}
              style={{ position:"fixed", top:0, right:0, bottom:0, zIndex:110, width:"82vw", maxWidth:300, background:primary.background, display:"flex", flexDirection:"column" }}>
              <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", padding:`0 ${primary.horizontalPadding}px`, height:primary.height, borderBottom:`1px solid ${primary.borderColor}33`, flexShrink:0 }}>
                <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                  {primary.logoImage && <img src={primary.logoImage === "/brand/savitri-jewellers-mark.png" ? "/brand/savitri-mark-120.webp" : primary.logoImage} alt="" style={{ width:24, height:24, borderRadius:"50%", objectFit:"cover", mixBlendMode:"multiply" }}/ >}
                  <span style={{ fontFamily:"'Cormorant Garamond',serif", fontSize:"1.1rem", color:primary.textColor }}>{primary.logoTitle} {primary.logoSubtitle}</span>
                </div>
                <button onClick={() => setOpen(false)} style={{ width:30, height:30, borderRadius:"50%", border:"none", background:"rgba(255,255,255,.1)", cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center" }}>
                  <X style={{ width:14, height:14, color:"white" }}/>
                </button>
              </div>

              {/* City selector mobile */}
              <div style={{ padding:"1rem 1.25rem", borderBottom:"1px solid rgba(255,255,255,.1)" }}>
                <p style={{ fontSize:10, color:"rgba(255,255,255,.4)", textTransform:"uppercase", letterSpacing:"0.12em", marginBottom:8 }}>Delivering to</p>
                <div style={{ display:"flex", gap:6 }}>
                  {cities.map(c => (
                    <button key={c.name} onClick={() => c.active && selectCity(c.name)}
                      style={{ padding:"0.35rem 0.75rem", borderRadius:20, fontSize:"0.75rem", fontWeight:500, cursor: c.active ? "pointer" : "default", border:"1px solid", borderColor: city===c.name ? "#30ac90" : "rgba(255,255,255,.2)", background: city===c.name ? "rgba(48,172,144,.2)" : "transparent", color: c.active ? (city===c.name?"#30ac90":"rgba(255,255,255,.6)") : "rgba(255,255,255,.25)" }}>
                      {c.name}{!c.active && " *"}
                    </button>
                  ))}
                </div>
              </div>

              <nav style={{ flex:1, overflowY:"auto", padding:`1rem ${primary.horizontalPadding}px` }}>
                {NAV.map(({ to, label, end }) => (
                  label === "Ecosystem" ? (
                    <div key={to}>
                      <button type="button" onClick={() => setEcosystemMenu((value) => !value)} aria-haspopup="menu" aria-expanded={ecosystemMenu}
                        style={{ display:"flex", alignItems:"center", justifyContent:"space-between", width:"100%", padding:`${primary.itemPaddingX}px`, border:0, borderRadius:primary.radius || 12, fontSize:`${primary.fontSize}px`, fontWeight:500, fontFamily:`'${primary.fontFamily}',sans-serif`, color:pathname === to ? primary.activeColor : primary.textColor, background:ecosystemMenu || pathname === to ? `${primary.activeColor}22` : "transparent", textAlign:"left", cursor:"pointer", marginBottom:2 }}>
                        {label}<ChevronDown style={{ width:15, height:15, transform:ecosystemMenu ? "rotate(180deg)" : "none", transition:"transform .2s" }}/>
                      </button>
                      {ecosystemMenu && (
                        <div role="menu" style={{ margin:"0.15rem 0 0.5rem 0.75rem", paddingLeft:"0.5rem", borderLeft:"1px solid rgba(255,255,255,.18)" }}>
                          <NavLink to="/ecosystem" role="menuitem" onClick={() => setEcosystemMenu(false)} style={{ display:"block", padding:"0.65rem 0.75rem", color:"rgba(255,255,255,.65)", fontSize:"0.85rem", textDecoration:"none" }}>Ecosystem overview</NavLink>
                          <NavLink to="/buildhub" role="menuitem" onClick={() => { setEcosystemMenu(false); setOpen(false); }} style={{ display:"block", padding:"0.65rem 0.75rem", color:"#f4ce7c", fontSize:"0.85rem", fontWeight:600, textDecoration:"none" }}>BuildHub</NavLink>
                          {["Marketing", "Business", "Other Ecosystem Apps"].map((item) => (
                            <div key={item} aria-disabled="true" style={{ display:"flex", alignItems:"center", justifyContent:"space-between", gap:8, padding:"0.65rem 0.75rem", color:"rgba(255,255,255,.38)", fontSize:"0.85rem" }}>
                              {item}<span style={{ fontSize:"0.65rem", color:"rgba(255,255,255,.3)", flexShrink:0 }}>Coming soon</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : (
                    <NavLink key={to} to={to} end={end}
                      style={({ isActive }) => ({
                        display:"flex", alignItems:"center", padding:`${primary.itemPaddingX}px`,
                        borderRadius:primary.radius || 12, fontSize:`${primary.fontSize}px`, fontFamily:`'${primary.fontFamily}',sans-serif`, fontWeight:500,
                        color: isActive ? primary.activeColor : primary.textColor,
                        background: isActive ? `${primary.activeColor}22` : "transparent",
                        textDecoration:"none", marginBottom:2,
                      })}>{label}</NavLink>
                  )
                ))}
                <div style={{ height:1, background:"rgba(255,255,255,.1)", margin:"0.75rem 0.25rem" }}/>
                {isAuthenticated ? (
                  <>
                    <div style={{ display:"flex", alignItems:"center", gap:10, padding:"0.75rem 1rem", marginBottom:4 }}>
                      <span style={{ width:36, height:36, borderRadius:"50%", background:"linear-gradient(135deg,#30ac90,#1a3c34)", display:"flex", alignItems:"center", justifyContent:"center", color:"white", fontSize:15, fontWeight:700, flexShrink:0 }}>{user?.fullName?.[0]}</span>
                      <div style={{ minWidth:0 }}>
                        <p style={{ fontSize:13, fontWeight:500, color:"white", overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{user?.fullName}</p>
                        <p style={{ fontSize:11, color:"rgba(255,255,255,.4)", overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{user?.phone}</p>
                      </div>
                    </div>
                    {[
                      { to:"/account",        Icon:User,    label:"My Account" },
                      { to:"/account/orders", Icon:Package, label:"My Orders"  },
                    ].map(({ to, Icon, label }) => (
                      <Link key={to} to={to} style={{ display:"flex", alignItems:"center", gap:10, padding:"0.875rem 1rem", borderRadius:"0.75rem", fontSize:"0.875rem", color:"rgba(255,255,255,.7)", textDecoration:"none", marginBottom:2 }}>
                        <Icon style={{ width:15, height:15, color:"#30ac90", flexShrink:0 }}/>{label}
                      </Link>
                    ))}
                    <button onClick={handleLogout} style={{ display:"flex", alignItems:"center", gap:10, width:"100%", padding:"0.875rem 1rem", borderRadius:"0.75rem", fontSize:"0.875rem", color:"#ef4444", background:"transparent", border:"none", cursor:"pointer", marginTop:4 }}>
                      <LogOut style={{ width:15, height:15, flexShrink:0 }}/>Sign Out
                    </button>
                  </>
                ) : (
                  <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
                    <Link to="/login"    style={{ display:"flex", alignItems:"center", justifyContent:"center", height:44, borderRadius:12, border:"2px solid rgba(255,255,255,.3)", color:"rgba(255,255,255,.8)", fontSize:"0.875rem", fontWeight:500, textDecoration:"none" }}>Log in</Link>
                    <Link to="/register" className="btn-terra" style={{ justifyContent:"center" }}>Create Account</Link>
                  </div>
                )}
              </nav>
              <div style={{ height:"env(safe-area-inset-bottom,0px)", flexShrink:0 }}/>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <style>{`
        .nav-destinations-panel{position:absolute;top:100%;left:0;right:0;z-index:120;box-shadow:0 12px 24px #33200d26}
        .nav-destinations-panel .experience-switcher{margin:0!important;min-height:0}
        .mobile-destinations-toggle{display:none;align-items:center;justify-content:center;width:36px;height:36px;border:1px solid #ffffff55;border-radius:50%;color:inherit;background:#ffffff19;cursor:pointer}
        @media(min-width:768px){.desk-nav{display:flex!important}.mob-only{display:none!important}}
        @media(max-width:767px){.desk-nav{display:none!important}.mobile-destinations-toggle{display:flex}}
      `}</style>
    </>
  );
}
