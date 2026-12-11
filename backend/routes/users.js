const router = require("express").Router();
const ctrl   = require("../controllers/userController");
const { protect, adminOnly } = require("../middleware/auth");
router.get("/",             protect, adminOnly, ctrl.getAll);
router.get("/delivery",     protect, adminOnly, ctrl.getDeliveryPartners);
router.post("/partner",     protect, adminOnly, ctrl.createPartner);
// Only full admins can provision or change developer access; developer access is never self-managed.
router.get("/admin/developers", protect, (req, res, next) => req.user?.role === "admin" ? next() : res.status(403).json({ success: false, message: "Super admin access required" }), ctrl.getDevelopers);
router.post("/admin/developers", protect, (req, res, next) => req.user?.role === "admin" ? next() : res.status(403).json({ success: false, message: "Super admin access required" }), ctrl.createDeveloper);
router.patch("/admin/developers/:id", protect, (req, res, next) => req.user?.role === "admin" ? next() : res.status(403).json({ success: false, message: "Super admin access required" }), ctrl.updateDeveloper);
router.patch("/:id",        protect, adminOnly, ctrl.update);
router.patch("/:id/toggle", protect, adminOnly, ctrl.toggle);
module.exports = router;
