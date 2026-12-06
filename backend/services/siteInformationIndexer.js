const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const SiteInformationFile = require("../models/SiteInformationFile");

const ROOT = path.resolve(__dirname, "../..");
const ALLOWED_EXTENSIONS = new Set([".js", ".jsx", ".ts", ".tsx", ".mjs", ".cjs", ".css", ".scss", ".sass", ".less", ".html", ".json", ".md", ".mdx", ".py", ".yml", ".yaml", ".toml", ".xml", ".sql", ".sh", ".ps1", ".conf"]);
const SKIP_DIRS = new Set(["node_modules", ".git", ".next", ".nuxt", "dist", "build", "coverage", ".cache", "cache", "vendor", "uploads", "private", "resumes", "media", "assets", "public", "target", ".vercel", ".vite", ".site-info-backups"]);
const SKIP_FILES = /(^|\/)(\.env($|\.)|.*\.(pem|key|p12|pfx|crt|cer|sqlite|db|log|lock|map|wasm|pdf|zip|mp4|mp3|png|jpe?g|gif|webp|avif|woff2?|ttf|otf|docx?|xlsx?|pptx?))$/i;
const MAX_FILE_BYTES = 700 * 1024;
const MAX_FILES = 12000;

function redactSource(source) {
  return source
    .replace(/((?:api[_-]?key|access[_-]?token|refresh[_-]?token|client[_-]?secret|secret|password|private[_-]?key|authorization)\s*[=:]\s*)(["'`]?)[^\s"'`,;}]+/gi, "$1$2[REDACTED]")
    .replace(/(Bearer\s+)[A-Za-z0-9._~+/=-]{12,}/gi, "$1[REDACTED]")
    .replace(/(mongodb(?:\+srv)?:\/\/)[^\s"'`]+/gi, "$1[REDACTED]");
}

function classify(relative, extension) {
  const p = relative.toLowerCase();
  const module = p.split("/")[0] || "root";
  let category = "source";
  if (/\.(css|scss|sass|less)$/.test(extension)) category = "styling";
  else if (/\.mdx?$/.test(extension)) category = "documentation";
  else if (/package\.json$|vite\.config|webpack|tailwind|postcss|\.ya?ml$|\.toml$|\.conf$/.test(p)) category = "configuration";
  else if (/\/routes?\/|routes?\.|\/controllers?\/|controller\./.test(p)) category = "api";
  else if (/\/models?\/|schema|\/migrations?\/|\.sql$/.test(p)) category = "database";
  else if (/cloudinary|upload|media|storage/.test(p)) category = "media";
  else if (/deploy|vercel|render|docker|\.ya?ml$|\.toml$/.test(p)) category = "deployment";
  else if (/\.jsx?$|\.tsx?$/.test(extension)) category = /\/pages?\/|page\./.test(p) ? "page" : /component|\/components?\//.test(p) ? "component" : "source";
  return { module, category };
}

function extract(source, extension) {
  const imports = new Set(); const exports = new Set(); const functions = new Set(); const components = new Set(); const apiEndpoints = new Set(); const cssClasses = new Set();
  if (/\.(js|jsx|ts|tsx|mjs|cjs)$/.test(extension)) {
    for (const m of source.matchAll(/(?:import\s+(?:[^'";]+?\s+from\s+)?|require\()\s*["']([^"']+)["']/g)) imports.add(m[1]);
    for (const m of source.matchAll(/export\s+(?:default\s+)?(?:async\s+)?(?:function|class|const|let|var)\s+([A-Za-z_$][\w$]*)/g)) exports.add(m[1]);
    for (const m of source.matchAll(/(?:async\s+)?function\s+([A-Za-z_$][\w$]*)\s*\(|(?:const|let)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:async\s*)?(?:\([^)]*\)|[A-Za-z_$][\w$]*)\s*=>/g)) functions.add(m[1] || m[2]);
    for (const m of source.matchAll(/<([A-Z][A-Za-z0-9_$]*)\b/g)) components.add(m[1]);
    for (const m of source.matchAll(/\b(?:router|app)\.(get|post|put|patch|delete|all)\s*\(\s*["'`]([^"'`]+)["'`]/gi)) apiEndpoints.add(`${m[1].toUpperCase()} ${m[2]}`);
    for (const m of source.matchAll(/["'`]((?:\/api\/)[^"'`\s]*)["'`]/g)) apiEndpoints.add(m[1]);
  }
  if (/\.(css|scss|sass|less)$/.test(extension)) {
    for (const m of source.matchAll(/\.([a-zA-Z_][\w-]*)/g)) cssClasses.add(m[1]);
  }
  return { imports: [...imports].slice(0, 120), exports: [...exports].slice(0, 80), functions: [...functions].slice(0, 100), components: [...components].slice(0, 100), apiEndpoints: [...apiEndpoints].slice(0, 120), cssClasses: [...cssClasses].slice(0, 200) };
}

function collectFiles(directory, output, relative = "") {
  let entries;
  try { entries = fs.readdirSync(directory, { withFileTypes: true }); } catch { return; }
  for (const entry of entries) {
    if (output.length >= MAX_FILES) return;
    const childRel = relative ? `${relative}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name.toLowerCase()) && !entry.name.startsWith(".") && !/(^|\/)(uploads?|private|resume|dataset|datasets|training-data)(\/|$)/i.test(childRel)) collectFiles(path.join(directory, entry.name), output, childRel);
      continue;
    }
    if (!entry.isFile() || SKIP_FILES.test(childRel) || !ALLOWED_EXTENSIONS.has(path.extname(entry.name).toLowerCase())) continue;
    try {
      const stat = fs.statSync(path.join(directory, entry.name));
      if (stat.size <= MAX_FILE_BYTES) output.push({ absolute: path.join(directory, entry.name), relative: childRel, size: stat.size });
    } catch { /* file disappeared while walking */ }
  }
}

async function indexProject({ force = false } = {}) {
  const files = []; collectFiles(ROOT, files);
  const discovered = new Set(files.map((file) => file.relative.replace(/\\/g, "/")));
  const previous = await SiteInformationFile.find({ path: { $in: [...discovered] } }).select("path hash").lean();
  const previousByPath = new Map(previous.map((file) => [file.path, file.hash]));
  let added = 0; let updated = 0; let unchanged = 0;
  let batch = [];
  for (const file of files) {
    const relative = file.relative.replace(/\\/g, "/");
    let raw;
    try { raw = fs.readFileSync(file.absolute, "utf8"); } catch { continue; }
    if (raw.includes("\u0000")) continue;
    const source = redactSource(raw);
    const hash = crypto.createHash("sha256").update(source).digest("hex");
    const existingHash = previousByPath.get(relative);
    if (!force && existingHash === hash) { unchanged += 1; continue; }
    const extension = path.extname(file.absolute).toLowerCase();
    const metadata = extract(source, extension);
    const labels = classify(relative, extension);
    batch.push({ updateOne: { filter: { path: relative }, update: { $set: { path: relative, name: path.basename(file.absolute), extension, ...labels, hash, size: file.size, ...metadata, source, indexedAt: new Date() } }, upsert: true } });
    existingHash ? updated += 1 : added += 1;
    if (batch.length >= 250) { await SiteInformationFile.bulkWrite(batch, { ordered: false }); batch = []; }
  }
  if (batch.length) await SiteInformationFile.bulkWrite(batch, { ordered: false });
  const removed = await SiteInformationFile.deleteMany({ path: { $nin: [...discovered] } });
  const total = await SiteInformationFile.countDocuments();
  return { total, added, updated, unchanged, removed: removed.deletedCount || 0, scanned: files.length, scannedAt: new Date(), root: path.basename(ROOT), capped: files.length >= MAX_FILES };
}

module.exports = { ROOT, indexProject, redactSource };
