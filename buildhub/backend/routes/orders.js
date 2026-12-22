const router = require("express").Router();
const ctrl   = require("../controllers/orderController");
const { protect, adminOnly } = require("../middleware/auth");

router.post("/",                ctrl.create);
router.get ("/lookup/:orderNumber", ctrl.getByNumber);

router.get   ("/",       protect, adminOnly, ctrl.adminList);
router.get   ("/stats",  protect, adminOnly, ctrl.adminStats);
router.patch ("/:id",    protect, adminOnly, ctrl.adminUpdate);

module.exports = router;
