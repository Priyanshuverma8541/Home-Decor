const Project = require("../models/Project");
const { cloudinary } = require("../config/cloudinary");

const slugify = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,60);

// PUBLIC — list with type filter
exports.list = async (req, res) => {
  try {
    const { type, category, featured, limit = 30 } = req.query;
    const filter = { isActive: true };
    if (type)     filter.type     = type;
    if (category) filter.category = category;
    if (featured === "true") filter.isFeatured = true;
    const projects = await Project.find(filter).sort({ order: 1, createdAt: -1 }).limit(Number(limit));
    res.json({ success:true, projects });
  } catch (err) {
    res.status(500).json({ success:false, message: err.message });
  }
};

// PUBLIC — single project detail (increments views)
exports.detail = async (req, res) => {
  try {
    const project = await Project.findOne({ slug: req.params.slug, isActive: true });
    if (!project) return res.status(404).json({ success:false, message:"Project not found" });
    project.views = (project.views || 0) + 1;
    project.save().catch(()=>{});
    res.json({ success:true, project });
  } catch (err) {
    res.status(500).json({ success:false, message: err.message });
  }
};

// ── ADMIN ─────────────────────────────────────────────
exports.adminListAll = async (req, res) => {
  try {
    const { type } = req.query;
    const filter = {};
    if (type) filter.type = type;
    const projects = await Project.find(filter).sort({ type: 1, order: 1, createdAt: -1 });
    res.json({ success:true, projects });
  } catch (err) {
    res.status(500).json({ success:false, message: err.message });
  }
};

exports.create = async (req, res) => {
  try {
    const data = parseProjectBody(req);

    // Generate unique slug
    let slug = slugify(data.title);
    let attempt = 0;
    while (await Project.findOne({ slug }) && attempt < 5) {
      slug = `${slugify(data.title)}-${Date.now().toString(36).slice(-4)}`;
      attempt++;
    }
    data.slug = slug;

    // Handle uploaded files
    if (req.files?.thumbnail?.[0]) data.thumbnail = req.files.thumbnail[0].path;
    if (req.files?.images)         data.images    = req.files.images.map(f => f.path);
    if (!data.thumbnail) return res.status(400).json({ success:false, message:"Thumbnail required" });

    const project = await Project.create(data);
    res.status(201).json({ success:true, project });
  } catch (err) {
    res.status(500).json({ success:false, message: err.message });
  }
};

exports.update = async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ success:false, message:"Project not found" });

    const data = parseProjectBody(req);
    if (req.files?.thumbnail?.[0]) data.thumbnail = req.files.thumbnail[0].path;
    if (req.files?.images?.length) data.images    = [...(project.images||[]), ...req.files.images.map(f => f.path)];

    Object.assign(project, data);
    await project.save();
    res.json({ success:true, project });
  } catch (err) {
    res.status(500).json({ success:false, message: err.message });
  }
};

exports.remove = async (req, res) => {
  try {
    const project = await Project.findByIdAndDelete(req.params.id);
    if (!project) return res.status(404).json({ success:false, message:"Project not found" });
    res.json({ success:true, message:"Deleted" });
  } catch (err) {
    res.status(500).json({ success:false, message: err.message });
  }
};

exports.toggle = async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ success:false, message:"Project not found" });
    project.isActive = !project.isActive;
    await project.save();
    res.json({ success:true, project });
  } catch (err) {
    res.status(500).json({ success:false, message: err.message });
  }
};

/**
 * Parse multipart form body — converts JSON-encoded fields back to objects/arrays.
 */
function parseProjectBody(req) {
  const data = { ...req.body };
  ["pricing","techStack","features","images"].forEach(key => {
    if (typeof data[key] === "string") {
      try { data[key] = JSON.parse(data[key]); } catch { /* keep as string */ }
    }
  });
  ["isFeatured","isActive"].forEach(key => {
    if (data[key] === "true")  data[key] = true;
    if (data[key] === "false") data[key] = false;
  });
  if (data.order)     data.order     = Number(data.order);
  if (data.purchases) data.purchases = Number(data.purchases);
  return data;
}
