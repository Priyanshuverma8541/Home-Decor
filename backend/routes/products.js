const router = require("express").Router();
const ctrl   = require("../controllers/productController");
const { protect, adminOnly } = require("../middleware/auth");
const { upload, uploadedFileUrl } = require("../config/cloudinary");
const uploadBuckets = new Map();
const publicUploadLimit = (req, res, next) => {
  const key = req.ip || req.socket.remoteAddress || "unknown", now = Date.now();
  const current = uploadBuckets.get(key);
  if (!current || now - current.startedAt > 60 * 60 * 1000) uploadBuckets.set(key, { startedAt: now, count: 0 });
  const bucket = uploadBuckets.get(key);
  if (bucket.count >= 18) return res.status(429).json({ success: false, message: "Too many image uploads. Please try again later." });
  bucket.count++;
  next();
};
router.post("/thikana-submit", ctrl.submitThikana);
router.post("/thikana-images", publicUploadLimit, upload.array("images", 8), (req, res) => {
  const urls = (req.files || []).map(uploadedFileUrl);
  if (!urls.length) return res.status(400).json({ success: false, message: "Select one or more images" });
  res.status(201).json({ success: true, images: urls });
});
router.get("/",             ctrl.getAll);
router.get("/:id",          ctrl.getOne);
router.post("/",            protect, adminOnly, upload.array("images", 5), ctrl.create);
router.put("/:id",          protect, adminOnly, upload.array("images", 5), ctrl.update);
router.delete("/:id",       protect, adminOnly, ctrl.remove);
router.patch("/:id/toggle", protect, adminOnly, ctrl.toggle);
module.exports = router;
