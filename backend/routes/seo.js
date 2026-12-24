const router = require("express").Router();
const Product = require("../models/Product");
const Page = require("../models/Page");
const Listing = require("../models/MarketplaceListing");
const ModuleProduct = require("../models/ModuleProduct");
const { Workspace } = require("../models/BusinessCRM");
const size = 20000;
function collections() {
  const now = new Date();
  return {
    products:[Product, { isActive:true, tenantId:null }, "_id", (p) => "/product/" + p._id],
    pages:[Page, { $or:[{ status:"published" }, { status:"scheduled", "schedule.publishAt":{ $lte:now } }],
      $and:[{ $or:[{ "schedule.expiresAt":null }, { "schedule.expiresAt":{ $gt:now } }] }], "seo.robots":{ $not:/^noindex/i } }, "slug", (p) => "/p/" + p.slug],
    careers:[Workspace, { paused:{ $ne:true }, sitePublished:{ $ne:null } }, "slug", (p) => "/careers/" + p.slug],
    listings:[Listing, { status:"active" }, "_id", (p) => "/marketplace/listing/" + p._id],
    tools:[ModuleProduct, { isPublished:true, status:"published", "visibility.directRoute":true, authenticationRequired:{ $ne:true },
      "allowedRoles.0":{ $exists:false }, approvedRelease:{ $ne:null } }, "routeSection productId", (p) => "/" + p.routeSection + "/" + p.productId],
  };
}
router.get("/urls", async (req, res, next) => {
  try {
    const groups = collections();
    res.set("Cache-Control", "public, max-age=300");
    if (!req.query.type) {
      const counts = await Promise.all(Object.entries(groups).map(async ([key, [Model, filter]]) => [key, await Model.countDocuments(filter)]));
      return res.json({ counts:Object.fromEntries(counts), pageSize:size });
    }
    const group = groups[req.query.type], page = Number(req.query.page);
    if (!group || !Number.isSafeInteger(page) || page < 1 || page > 100000) return res.status(400).json({ message:"Invalid sitemap page" });
    const [Model, filter, fields, path] = group;
    const rows = await Model.find(filter).select(fields).sort({ _id:1 }).skip((page - 1) * size).limit(size).lean();
    res.json({ paths:rows.map(path) });
  } catch (error) { next(error); }
});
router.get("/listing/:id", async (req, res, next) => {
  if (!/^[a-f0-9]{24}$/i.test(req.params.id)) return res.status(404).end();
  try {
    const listing = await Listing.findOne({ _id:req.params.id, status:"active" }).select("title description images").lean();
    if (!listing) return res.status(404).end();
    res.json({ listing });
  } catch (error) { next(error); }
});
module.exports = router;
