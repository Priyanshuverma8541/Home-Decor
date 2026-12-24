export const BRAND = "Savitri Livings";
export const HOME_TITLE = "Savitri Livings | Digital Ecosystem, AI & Business Solutions";
export const HOME_DESCRIPTION = "Discover Savitri Livings, an integrated digital ecosystem for shopping, business management, AI-powered tools, website development and growth opportunities.";
export const HOME_HEADING = "One Digital Ecosystem. Endless Possibilities.";
export const DEFAULT_SITE = "https://home-decor-inky.vercel.app";
export const brandAreas = [
  { name:"Savitri Core", description:"The connected foundation for Savitri Livings experiences.", path:"/ecosystem" },
  { name:"Savitri Commerce", description:"Discover shopping, collections and local marketplaces.", path:"/shop" },
  { name:"Savitri Business", description:"Explore business tools, CRM and partnerships.", path:"/my-crm" },
  { name:"Savitri Intelligence", description:"Meet ALIA and explore AI-powered assistance.", path:"/livings-ai" },
  { name:"Savitri Development", description:"Build websites, portfolios and digital projects.", path:"/development" },
  { name:"Savitri Opportunities", description:"Explore careers, learning and professional growth.", path:"/career-growth" },
];
const routes = {
  "/": [HOME_TITLE, HOME_DESCRIPTION, HOME_HEADING],
  "/ecosystem": ["Digital Ecosystem", "Explore the six areas of Savitri Livings, from commerce and business to AI, development and opportunities."],
  "/shop": ["Shop & Collections", "Browse Savitri Livings collections, gifts, jewellery and lifestyle products."],
  "/mall": ["Virtual Mall", "Explore the Savitri Livings virtual mall and discover connected shopping experiences."],
  "/living": ["Living Properties", "Explore property and rental enquiries for homes in Kolkata."],
  "/marketplace": ["Local Marketplace", "Discover local marketplace listings and connect with sellers on Savitri Livings."],
  "/explorer": ["SL Explorer", "Discover places and local experiences with SL Explorer."],
  "/my-crm": ["Personal CRM", "Organize contacts and follow-ups in your Savitri Livings personal CRM."],
  "/business-crm": ["Business CRM", "Manage business workspaces, recruitment pipelines, forms and career sites."],
  "/livings-ai": ["ALIA AI Assistant", "Chat with ALIA, the Savitri Livings AI assistant, and explore platform tools."],
  "/development": ["Development", "Explore website builders, developer tools and digital creation on Savitri Livings."],
  "/buildhub": ["BuildHub", "Explore digital project services and collaborate with BuildHub."],
  "/portfolio-builder": ["Website & Portfolio Builder", "Create and publish a website or portfolio with the Savitri Livings builder."],
  "/buildhub": ["BuildHub", "Explore digital project services and BuildHub on Savitri Livings."],
  "/career-growth": ["Career Growth", "Explore employer opportunities, professional resources and career growth tools."],
  "/growth-livings": ["Growth Livings", "Discover professional growth resources and opportunities with Growth Livings."],
  "/skillup": ["SkillUp", "Explore learning resources and skill-building opportunities."],
  "/earn": ["Earn", "Explore earning opportunities and rewards on Savitri Livings."],
  "/automation": ["Automation", "Explore automation experiences and connected digital tools."],
  "/tools": ["Tools", "Find practical tools for building, learning and managing work."],
  "/tools/developer-zone": ["Developer Zone", "Explore developer resources and checklist tools."],
  "/games": ["Games", "Explore games and interactive experiences on Savitri Livings."],
  "/games/hit-machar": ["Hit Machar", "Play Hit Machar in the Savitri Livings arcade."],
  "/games/modi-dash": ["Modi Dash", "Play Modi Dash in the Savitri Livings arcade."],
  "/transport": ["Transport", "Explore transport services on Savitri Livings."],
  "/marketplace/sell": ["Seller Hub", "Manage your marketplace seller experience.", "", true],
  "/media-downloader": ["Media Downloader", "Explore the media downloader tool.", "", true],
  "/developer": ["Developer Dashboard", "Manage your developer workspace.", "", true],
  "/tools/developer-zone/checklists": ["Checklist Tools", "Explore developer checklist tools."],
  "/portfolio/archana": ["Portfolio", "Explore this professional portfolio."],
  "/reels": ["Reels", "Discover short videos and community stories on Savitri Livings."],
  "/savitri-savinexa": ["Savitri Livings × SaviNexa", "Explore talent and career opportunities with SaviNexa."],
  "/about": ["About", "Learn about Savitri Livings and its connected digital ecosystem."],
  "/contact": ["Contact", "Contact Savitri Livings for help, enquiries and partnerships."],
  "/faqs": ["Frequently Asked Questions", "Find answers to common questions about Savitri Livings."],
  "/legal": ["Legal & Privacy", "Read the Savitri Livings terms, privacy and returns information."],
  "/partner-with-us": ["Partner With Us", "Explore partnership opportunities with Savitri Livings."],
  "/login": ["Sign In", "Sign in to your Savitri Livings account.", "", true],
  "/register": ["Create Account", "Create a Savitri Livings account.", "", true],
  "/account": ["My Account", "Manage your Savitri Livings account.", "", true],
  "/account/orders": ["My Orders", "View your Savitri Livings orders.", "", true],
  "/account/wallet": ["Wallet", "View your Savitri Livings wallet.", "", true],
  "/cart": ["Shopping Cart", "Review your Savitri Livings cart.", "", true],
};
export const publicRoutes = Object.entries(routes).filter(([, value]) => !value[3]).map(([path]) => path);
export const staticRoutes = Object.keys(routes).filter(path => path !== "/");
export function normalizeSite(value) {
  try { const u = new URL(value || DEFAULT_SITE); return ["https:", "http:"].includes(u.protocol) ? u.origin : DEFAULT_SITE; }
  catch { return DEFAULT_SITE; }
}
export function routeSeo(path, site = DEFAULT_SITE) {
  const clean = (String(path || "/").split(/[?#]/)[0].replace(/\/+$/, "") || "/");
  let entry = routes[clean];
  if (!entry && /^\/product\/[^/]+$/.test(clean)) entry = ["Product", "Explore this product on Savitri Livings."];
  if (!entry && /^\/p\/[^/]+$/.test(clean)) entry = ["Published Page", "Explore a published Savitri Livings page."];
  if (!entry && /^\/careers\/[^/]+$/.test(clean)) entry = ["Employer Careers", "Explore employer career opportunities."];
  if (!entry && /^\/marketplace\/listing\/[a-f0-9]{24}$/i.test(clean)) entry = ["Marketplace Listing", "Explore this marketplace listing."];
  if (!entry && /^\/(tools|development|games)\/[a-z0-9-]+$/.test(clean)) entry = ["Platform Tool", "Explore this Savitri Livings tool.", "", true];
  if (!entry && clean.startsWith("/portfolio/archana/")) entry = ["Portfolio", "Explore this professional portfolio."];
  if (!entry && /^\/apply-form\/[^/]+$/.test(clean)) entry = ["Application Form", "Complete an employer application form.", "", true];
  if (!entry && /^\/tools\/developer-zone\/checklist\/[^/]+$/.test(clean)) entry = ["Checklist Editor", "Edit a developer checklist.", "", true];
  if (!entry && /^\/savinexa(?:\/.*)?$/.test(clean)) entry = ["SaviNexa", "Explore SaviNexa career opportunities.", "", true];
  const [label, description, heading, noindex] = entry || ["Page", "Explore Savitri Livings.", "", true];
  const url = normalizeSite(site) + (clean === "/" ? "/" : clean);
  return { title: clean === "/" ? label : label + " | Savitri Livings", description, heading: heading || label,
    canonical: url, image: normalizeSite(site) + "/brand/social-ecosystem.jpg", robots: noindex ? "noindex,nofollow" : "index,follow" };
}
