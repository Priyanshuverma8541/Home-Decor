// CMS route inventory. Existing application routes remain the default page renderer;
// admins can add managed sections or publish a CMS replacement for each route.
module.exports = [
  ["/", "Home"], ["/login", "Login"], ["/register", "Register"], ["/p/:slug", "Published page"], ["/mall", "3D Mall"], ["/living", "Living Properties"], ["/savitri-savinexa", "Savitri Savinexa"],
  ["/shop", "Shop"], ["/product/:id", "Product detail"], ["/cart", "Cart"], ["/about", "About"], ["/contact", "Contact"], ["/faqs", "FAQs"], ["/legal", "Legal"],
  ["/account", "Account"], ["/my-crm", "My CRM"], ["/account/orders", "My Orders"], ["/account/wallet", "Wallet"], ["/skillup", "SkillUp"], ["/transport", "Transport"], ["/earn", "Earn"],
  ["/marketplace", "Marketplace"], ["/explorer", "SL Explorer"], ["/portfolio-builder", "Website Builder"], ["/development", "Development"], ["/buildhub", "BuildHub"], ["/games", "Games"],
  ["/games/hit-machar", "Hit Machar"], ["/games/modi-dash", "Modi Dash"], ["/reels", "Reels"], ["/media-downloader", "Media Downloader"], ["/developer", "Developer"], ["/livings-ai", "Livings AI"],
  ["/marketplace/listing/:id", "Marketplace listing"], ["/marketplace/sell", "Seller Hub"], ["/savinexa/*", "Savinexa"], ["/ecosystem", "Ecosystem"], ["/growth-livings", "Growth Livings"], ["/career-growth", "Career Growth"],
  ["/automation", "Automation"], ["/tools", "Tools"], ["/tools/developer-zone", "Developer Zone"], ["/tools/developer-zone/checklist/:templateId", "Checklist editor"], ["/partner-with-us", "Partner with us"], ["/:section/:productId", "Platform module pages"],
];
