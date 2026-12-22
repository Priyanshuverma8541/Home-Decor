/**
 * Seeds the 3 projects you already built (Savitri Livings, Savitri Jewellers, IntegroHub)
 * + 2 portfolio entries so /students and /services aren't empty on launch day.
 *
 * Run: node scripts/seedProjects.js
 *
 * After running, replace the placeholder thumbnails with real screenshots from admin panel.
 */
const mongoose = require("mongoose");
const dotenv   = require("dotenv");
const path     = require("path");

dotenv.config({ path: path.join(__dirname, "..", ".env") });
const Project  = require("../models/Project");
const Settings = require("../models/Settings");

const PLACEHOLDER_THUMB = "https://res.cloudinary.com/dm1ogy75e/image/upload/v1700000000/buildhub-placeholder.png";

const SELLABLES = [
  {
    type: "sellable",
    title: "Savitri Livings — Full E-commerce Platform",
    slug: "savitri-livings-ecommerce",
    shortDesc: "Complete MERN e-commerce with admin panel, multi-city, WhatsApp + UPI + Razorpay payments, and live order tracking.",
    longDesc: "A production-grade e-commerce platform deployed and earning revenue. Full backend with 6 models, admin panel with CRM and analytics, customer-facing storefront with 3-step checkout, real-time order updates via Socket.io. Includes complete documentation and deployment on Render + Vercel.",
    thumbnail: PLACEHOLDER_THUMB,
    category: "mern",
    techStack: ["React","Node.js","Express","MongoDB","Tailwind","Socket.io","Razorpay","Cloudinary"],
    features: [
      "Customer storefront with cart and checkout",
      "Admin panel — orders, products, CRM, analytics",
      "Multi-city support with city-based product filtering",
      "Real-time order tracking via Socket.io",
      "Three payment methods: Razorpay, UPI/QR, WhatsApp",
      "Image upload via Cloudinary",
      "Auto CRM lead creation on every order",
      "Full deployment guide for Render + Vercel",
      "Complete technical documentation included",
    ],
    pricing: { codeOnly: 499, codeAndCall: 999, mentorship: 1999, customBuild: 4999 },
    isFeatured: true, order: 1,
  },
  {
    type: "sellable",
    title: "Savitri Jewellers — Luxury E-commerce",
    slug: "savitri-jewellers-luxury",
    shortDesc: "Premium gold/dark themed jewellery e-commerce with WhatsApp ordering, Razorpay, and admin panel.",
    longDesc: "Beautiful luxury-themed e-commerce site with a distinct gold/black aesthetic. Same MERN architecture as Savitri Livings but completely different design language — perfect to learn how to theme one codebase for different brands.",
    thumbnail: PLACEHOLDER_THUMB,
    category: "mern",
    techStack: ["React","Node.js","Express","MongoDB","Tailwind","Razorpay"],
    features: [
      "Luxury gold/dark theme design system",
      "Product catalog with category filtering",
      "Cart, checkout, and order tracking",
      "WhatsApp + UPI payment integration",
      "Admin panel for product and order management",
      "Mobile-first responsive design",
      "SEO-optimized product pages",
    ],
    pricing: { codeOnly: 499, codeAndCall: 999, mentorship: 1999, customBuild: 4999 },
    isFeatured: true, order: 2,
  },
  {
    type: "sellable",
    title: "IntegroHub — Salesforce Integration SaaS",
    slug: "integrohub-saas",
    shortDesc: "Multi-tenant SaaS platform with Salesforce integration, JS snippet capture, and encrypted credentials.",
    longDesc: "An advanced multi-tenant SaaS that connects any website to Salesforce. Includes JS snippet for auto-capturing forms, AES-256 encrypted credential storage, two-way sync, sync logs with retry, owner admin panel for managing tenants. Great for learning multi-tenant architecture and SaaS patterns.",
    thumbnail: PLACEHOLDER_THUMB,
    category: "fullstack",
    techStack: ["React","Node.js","Express","MongoDB","jsforce","crypto-js","Tailwind"],
    features: [
      "Complete multi-tenant SaaS architecture",
      "Salesforce integration with username/password + token auth",
      "AES-256 encryption for credential storage",
      "JS snippet that auto-captures forms on customer sites",
      "Sync logs with retry capability",
      "Tenant dashboard + owner admin panel (2 separate apps)",
      "API key system with public/secret key pairs",
      "Plan-based quota management",
      "Extensible field mapping (hardcoded v1, UI-based v2)",
    ],
    pricing: { codeOnly: 999, codeAndCall: 1499, mentorship: 2499, customBuild: 7999 },
    isFeatured: true, order: 3,
  },
];

const PORTFOLIO = [
  {
    type: "portfolio",
    title: "Savitri Livings — Live E-commerce",
    slug: "portfolio-savitri-livings",
    shortDesc: "Built and deployed a complete home decor e-commerce platform.",
    longDesc: "End-to-end product: backend, admin panel, customer site, three payment methods, real-time order updates. Currently live and serving customers in Buxar, Bihar.",
    thumbnail: PLACEHOLDER_THUMB,
    category: "mern",
    clientName: "Savitri Livings",
    industry: "E-commerce / Home Decor",
    builtIn: "3 weeks",
    techStack: ["MERN","Tailwind","Razorpay","Socket.io"],
    features: ["Customer storefront","Admin CRM","Live tracking","Payment integration"],
    liveDemoUrl: "https://savitri-livings.vercel.app",
    isFeatured: true, order: 1,
  },
  {
    type: "portfolio",
    title: "IntegroHub — SaaS for Salesforce Integration",
    slug: "portfolio-integrohub",
    shortDesc: "Built a multi-tenant SaaS that connects any website to Salesforce.",
    longDesc: "Designed and built a complete SaaS product including encrypted credential storage, multi-tenant architecture, JS snippet for customer sites, and platform admin panel.",
    thumbnail: PLACEHOLDER_THUMB,
    category: "fullstack",
    clientName: "IntegroHub",
    industry: "SaaS",
    builtIn: "4 weeks",
    techStack: ["MERN","Salesforce","Multi-tenant","jsforce"],
    features: ["Multi-tenant SaaS","Salesforce sync","JS snippet","Encrypted credentials"],
    liveDemoUrl: "https://integrohub.vercel.app",
    isFeatured: true, order: 2,
  },
];

(async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("✅ Connected\n");

    // Seed settings if missing
    let settings = await Settings.findOne();
    if (!settings) {
      settings = await Settings.create({});
      console.log("✅ Default Settings created");
    } else {
      console.log("ℹ️ Settings already exist (skipping)");
    }

    // Seed projects (only if not already present)
    let created = 0, skipped = 0;
    for (const p of [...SELLABLES, ...PORTFOLIO]) {
      const existing = await Project.findOne({ slug: p.slug });
      if (existing) { skipped++; continue; }
      await Project.create(p);
      created++;
      console.log(`✅ ${p.type}: ${p.title}`);
    }
    console.log(`\n🎉 Seed complete — ${created} created, ${skipped} skipped`);
    console.log("\nNext steps:");
    console.log("1. Login to admin panel");
    console.log("2. Edit each project — replace placeholder thumbnail with real screenshots");
    console.log("3. Set privateGithubUrl + docsPdfUrl for each sellable project");
    console.log("4. Update settings (UPI ID, founder photo, etc.)");
    process.exit(0);
  } catch (err) {
    console.error("❌", err.message); process.exit(1);
  }
})();
