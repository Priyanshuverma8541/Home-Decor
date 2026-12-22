const router = require("express").Router();
const ctrl   = require("../controllers/settingsController");
const { protect, adminOnly } = require("../middleware/auth");
const { upload } = require("../config/cloudinary");

router.get ("/",                ctrl.getPublic);
router.post("/validate-coupon", ctrl.validateCoupon);

router.get ("/admin",        protect, adminOnly, ctrl.getAdmin);
router.put ("/",             protect, adminOnly, ctrl.update);
router.post("/upload-qr",    protect, adminOnly, upload.single("qr"),    ctrl.uploadQR);
router.post("/upload-photo", protect, adminOnly, upload.single("photo"), ctrl.uploadPhoto);

module.exports = router;
