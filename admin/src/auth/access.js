const SECTION_BY_PATH = {
  "/": "dashboard", "/team-access": "settings",
  "/orders": "commerce", "/products": "commerce", "/shops": "commerce", "/marketplace": "commerce",
  "/users-data": "customers", "/crm": "customers", "/audience": "customers", "/partners": "customers",
  "/campaigns": "marketing", "/marketing": "marketing", "/push-notifications": "marketing",
  "/explorer": "growth", "/explorer/hr-crm": "growth", "/career-growth": "growth", "/skillup-earn": "growth", "/growth-livings": "growth", "/buildhub": "growth", "/business-opportunities": "growth",
  "/site-studio": "content", "/site-experience": "content", "/site-pages": "content", "/pages": "content", "/savinexa": "content", "/savinexa/website": "content", "/arcade": "content", "/arcade/modi-dash": "content",
  "/agent": "ai", "/livings-ai": "ai",
  "/platform": "platform", "/modules": "platform", "/client-stores": "platform", "/developer-zone/checklists": "platform", "/intelligence": "platform",
  "/privacy": "privacy", "/settings": "settings", "/analytics": "analytics", "/development-desk": "development",
};

export function hasAdminPathAccess(user, pathname) {
  if (user?.role === "admin") return true;
  if (user?.role !== "developer") return false;
  if (pathname === "/team-access" || pathname.startsWith("/team-access/")) return false;
  const matched = Object.keys(SECTION_BY_PATH).sort((a, b) => b.length - a.length).find((path) => pathname === path || (path !== "/" && pathname.startsWith(`${path}/`)));
  const section = SECTION_BY_PATH[matched || pathname];
  return Boolean(section && user.adminPermissions?.includes(section));
}

export function adminSectionForPath(pathname) {
  return SECTION_BY_PATH[pathname] || "";
}
