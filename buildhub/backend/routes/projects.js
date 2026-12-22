const router = require("express").Router();
const ctrl   = require("../controllers/projectController");
const { protect, adminOnly } = require("../middleware/auth");
const { upload } = require("../config/cloudinary");

const projectUpload = upload.fields([
  { name: "thumbnail", maxCount: 1 },
  { name: "images",    maxCount: 5 },
]);

router.get   ("/",       ctrl.list);
router.get   ("/:slug",  ctrl.detail);

// admin
router.get   ("/admin/all",     protect, adminOnly, ctrl.adminListAll);
router.post  ("/",              protect, adminOnly, projectUpload, ctrl.create);
router.put   ("/:id",           protect, adminOnly, projectUpload, ctrl.update);
router.delete("/:id",           protect, adminOnly, ctrl.remove);
router.patch ("/:id/toggle",    protect, adminOnly, ctrl.toggle);

module.exports = router;
