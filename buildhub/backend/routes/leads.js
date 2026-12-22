const router = require("express").Router();
const ctrl   = require("../controllers/leadController");
const { protect, adminOnly } = require("../middleware/auth");

router.post("/", ctrl.create);

router.get   ("/",       protect, adminOnly, ctrl.list);
router.get   ("/stats",  protect, adminOnly, ctrl.stats);
router.patch ("/:id",    protect, adminOnly, ctrl.update);
router.delete("/:id",    protect, adminOnly, ctrl.remove);

module.exports = router;
