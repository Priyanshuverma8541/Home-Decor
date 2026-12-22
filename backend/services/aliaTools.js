const { z } = require("zod");
const crypto = require("crypto");
const mcp = require("./aliaMcpProviders");
const Product = require("../models/Product");
const Listing = require("../models/MarketplaceListing");
const CareerJob = require("../models/CareerJob");
const CareerCompany = require("../models/CareerCompany");
const SavinexaJob = require("../modules/savinexa/models/SavinexaJob");
const BuildProject = require("../modules/buildhub/models/Project");
const Learning = require("../models/SkillUpContent");
const Knowledge = require("../models/LivingsAIKnowledge");
const Order = require("../models/Order");
const Campaign = require("../models/Campaign");
const PushCampaign = require("../models/PushCampaign");
const CRM = require("../models/PersonalCRMRecord");
const Task = require("../models/DevelopmentTask");
const { AliaToolConfig, AliaToolRun, AliaMemory } = require("../models/AliaOperations");

const term = z.string().trim().max(100).optional();
const limit = z.number().int().min(1).max(20).default(8);
const search = z.object({ query: term, limit });
const escape = (s) => String(s || "").replace(/[.*+?^{}$|[\]\\]/g, "\\$&");
const matching = (query, fields) => query ? { $or: fields.map((field) => ({ [field]: { $regex: escape(query), $options: "i" } })) } : {};
const rows = (items, base, id = "_id") => items.map((item) => ({ ...item, url: base + encodeURIComponent(String(item[id])) }));
const routes = ["/", "/shop", "/mall", "/living", "/marketplace", "/buildhub", "/career-growth", "/savitri-savinexa", "/skillup", "/explorer", "/transport", "/games", "/reels", "/portfolio-builder", "/portfolio/archana", "/my-crm", "/account/orders", "/account/wallet", "/tools/developer-zone", "/livings-ai", "/automation"];
const definitions = [];
function define(name, description, scope, schema, run, mode = "read") {
  definitions.push({ name, description, scope, schema, run, mode });
}
define("search_products", "Find active Savitri catalogue products. Search name, description or category.", "public", search, async ({ query, limit }) => {
  const items = await Product.find({ tenantId: null, isActive: true, ...matching(query, ["name","description","category","tags"]) }).select("name category price stock images material description").sort({ createdAt: -1 }).limit(limit).lean();
  return { items: rows(items, "/product/") };
});
define("search_marketplace", "Find active marketplace listings by title, description, category or city.", "public", search.extend({ city: term }), async ({ query, city, limit }) => {
  const items = await Listing.find({ status: "active", ...(city ? { "location.city": { $regex: escape(city), $options: "i" } } : {}), ...matching(query, ["title","description","category"]) }).select("title description category subcategory price images location").sort({ featured: -1, createdAt: -1 }).limit(limit).lean();
  return { items: rows(items, "/marketplace/listing/") };
});
define("search_jobs", "Find open verified jobs and published SaviNexa roles. Directory companies do not imply vacancies.", "public", search, async ({ query, limit }) => {
  const open = { status: "open", $and: [{ $or: [{ deadlineAt: null }, { deadlineAt: { $gte: new Date() } }] }, matching(query, ["title","companyName","location","skills"])] };
  const [jobs, linked] = await Promise.all([
    CareerJob.find(open).select("title companyName location skills employmentType applicationUrl sourceUrl deadlineAt").limit(limit).lean(),
    SavinexaJob.find({ status: "published", ...matching(query, ["title","department","location"]) }).select("title department location employmentType").limit(limit).lean(),
  ]);
  return { items: [...jobs.map(j => ({ ...j, url: "/career-growth" })), ...linked.map(j => ({ ...j, companyName: "Savitri Livings · SaviNexa", url: "/savitri-savinexa" }))].slice(0, limit) };
});
define("search_companies", "Find active company directory profiles. Presence does not establish hiring.", "public", search, async ({ query, limit }) => ({
  items: (await CareerCompany.find({ active: true, ...matching(query, ["name","description","sectorLabel","industryLabel","locations","techStacks"]) }).select("name description sectorLabel industryLabel locations techStacks officialWebsite careersUrl sourceName sourceUrl").limit(limit).lean()).map(x => ({ ...x, url: "/career-growth" })),
}));
define("search_buildhub", "Find published BuildHub projects and portfolio examples.", "public", search, async ({ query, limit }) => ({
  items: rows(await BuildProject.find({ isActive: true, ...matching(query, ["title","shortDesc","category","techStack"]) }).select("title slug shortDesc category techStack pricing type").limit(limit).lean(), "/buildhub?project=", "slug"),
}));
define("search_learning", "Find published SkillUp learning material.", "public", search, async ({ query, limit }) => ({
  items: (await Learning.find({ status: "published", ...matching(query, ["title","excerpt","category","tags"]) }).select("title slug excerpt category type href").limit(limit).lean()).map(x => ({ ...x, url: "/skillup" })),
}));
define("search_knowledge", "Find approved public Savitri knowledge sources.", "public", search, async ({ query, limit }) => ({
  items: await Knowledge.find({ tenantId: null, active: true, audience: "public", ...matching(query, ["title","content"]) }).select("title content sourceLabel sourceUrl").limit(limit).lean(),
}));
define("open_platform_page", "Open a known Savitri page in the current browser.", "public", z.object({ path: z.enum(routes) }), async ({ path }) => ({ navigateTo: path }));
define("get_local_time", "Get the current date and time in a named timezone.", "public", z.object({ timezone: z.string().max(80).default("Asia/Kolkata") }), async ({ timezone }) => {
  try { return { timezone, time: new Intl.DateTimeFormat("en-IN", { timeZone: timezone, dateStyle: "full", timeStyle: "long" }).format(new Date()) }; }
  catch { throw Object.assign(new Error("Choose a valid timezone."), { status: 400 }); }
});
define("my_orders", "List the signed-in user's recent orders and statuses.", "user", z.object({ limit }), async ({ limit }, { user }) => ({
  items: await Order.find({ customerId: user._id, tenantId: null }).select("orderNumber status paymentStatus grandTotal createdAt expectedDelivery").sort({ createdAt: -1 }).limit(limit).lean(), url: "/account/orders",
}));
define("my_follow_ups", "List the signed-in user's personal CRM trackers.", "user", z.object({ limit }), async ({ limit }, { user }) => ({
  items: await CRM.find({ ownerId: user._id, kind: "tracker" }).select("title status dueAt category notes").sort({ dueAt: 1, updatedAt: -1 }).limit(limit).lean(), url: "/my-crm",
}));
define("my_preferences", "Read the signed-in user's saved ALIA preferences.", "user", z.object({}), async (_, { user }) => ({
  preferences: (await AliaMemory.findOne({ userId: user._id }).lean())?.preferences || [],
}));
define("prepare_preference", "Prepare a preference to remember after the user reviews it.", "user", z.object({ preference: z.string().trim().min(2).max(300) }), async (args) => ({ proposal: { action: "save_preference", args, summary: "Remember: " + args.preference } }), "prepare");
define("prepare_follow_up", "Prepare a personal follow-up tracker for review.", "user", z.object({ title: z.string().trim().min(2).max(120), dueAt: z.string().datetime().optional(), notes: z.string().max(1000).optional() }), async (args) => ({ proposal: { action: "save_follow_up", args, summary: "Create follow-up: " + args.title } }), "prepare");
define("development_tasks", "List Development Desk tasks for staff by project, priority or status.", "admin", z.object({ project: term, priority: z.enum(["Critical","High","Medium","Low"]).optional(), status: z.enum(["New","Planned","In Progress","On Hold","In Review","Done","Closed"]).optional(), limit }), async ({ project, priority, status, limit }) => ({
  items: await Task.find({ ...(project ? { project } : {}), ...(priority ? { priority } : {}), ...(status ? { status } : {}) }).select("taskId title project priority status dueDate").sort({ dueDate: 1, updatedAt: -1 }).limit(limit).lean(), url: "/development-desk",
}));
define("prepare_development_task", "Prepare a new Development Desk task for an administrator to review.", "admin", z.object({ title: z.string().trim().min(2).max(180), description: z.string().max(4000).default(""), project: z.string().trim().min(1).max(100).default("Platform"), priority: z.enum(["Critical","High","Medium","Low"]).default("Medium") }), async (args) => ({ proposal: { action: "create_development_task", args, summary: "Create task: " + args.title } }), "prepare");
define("prepare_campaign_draft", "Prepare an email, WhatsApp or push campaign draft for administrator review. This never sends messages.", "admin", z.object({
  channel: z.enum(["email", "whatsapp", "push"]), name: z.string().trim().min(2).max(100),
  message: z.string().trim().min(2).max(2000), subject: z.string().trim().max(100).optional(),
  audience: z.enum(["all", "leads", "customers", "repeat", "interested"]).default("interested"),
  appId: z.enum(["app_savitri_livings", "app_savinexa", "app_savitri_kolkata", "app_gangabhog"]).default("app_savitri_livings"),
}), async (args) => {
  if (args.channel === "push" && args.message.length > 300) throw Object.assign(new Error("Push messages must be 300 characters or fewer."), { status: 400 });
  return { proposal: { action: "create_campaign_draft", args, summary: "Save " + args.channel + " draft: " + args.name } };
}, "prepare");
define("development_progress", "Get actual Development Desk status counts and overdue or on-hold totals, optionally for a project.", "admin", z.object({ project: term }), async ({ project }) => {
  const filter = project ? matching(project, ["project"]) : {};
  const [byStatus, overdue, onHold] = await Promise.all([
    Task.aggregate([{ $match: filter }, { $group: { _id: "$status", count: { $sum: 1 } } }]),
    Task.countDocuments({ ...filter, dueDate: { $lt: new Date() }, status: { $nin: ["Done", "Closed"] } }),
    Task.countDocuments({ ...filter, status: "On Hold" }),
  ]);
  return { byStatus, overdue, onHold, url: "/development-desk" };
});
define("business_summary", "Summarise platform lead counts, follow-ups and development progress for administrators.", "admin", z.object({
  metrics: z.array(z.enum(["lead_funnel", "follow_up_health", "lead_sources", "marketing_consent_health", "workspace_summary", "development_task_summary"])).max(6).optional(),
}), async ({ metrics }) => {
  const { executeReadOnlyTools } = require("./intelligenceTools");
  return { items: await executeReadOnlyTools(metrics || ["lead_funnel","follow_up_health","development_task_summary"]) };
});
const allowed = (tool, user) => tool.scope === "public" || (tool.scope === "user" && !!user) || (tool.scope === "admin" && user?.role === "admin");
async function config() { return await AliaToolConfig.findOne({ key: "global" }).lean() || { enabled: true, disabledTools: [] }; }
function describe(tool) {
  const schema = z.toJSONSchema(tool.schema, { target: "draft-7" });
  delete schema.$schema;
  return { name: tool.name, description: tool.description, scope: tool.scope, mode: tool.mode, inputSchema: schema };
}
async function catalogue(user, all = false) {
  const settings = await config();
  const local = definitions.filter(t => all || (settings.enabled !== false && !settings.disabledTools?.includes(t.name) && allowed(t, user))).map(describe);
  const external = (all || user?.role === "admin") ? await mcp.catalogue() : [];
  return [...local, ...external.filter(t => all || (settings.enabled !== false && !settings.disabledTools?.includes(t.name)))];
}
async function execute(name, input, user, { log = true } = {}) {
  const tool = definitions.find(t => t.name === name);
  const settings = await config();
  if (!tool && name.startsWith("mcp_")) {
    const external = (await mcp.catalogue()).find(t => t.name === name);
    if (!external || settings.enabled === false || settings.disabledTools?.includes(name) || user?.role !== "admin") throw Object.assign(new Error("This tool is unavailable."), { status: 403 });
    const start = Date.now();
    try {
      const result = await mcp.call(name, input);
      if (log) await AliaToolRun.create({ userId: user._id, tool: name, outcome: result.isError ? "failed" : "completed", durationMs: Date.now() - start }).catch(() => {});
      return result;
    } catch (error) {
      if (log) await AliaToolRun.create({ userId: user._id, tool: name, outcome: "failed", durationMs: Date.now() - start }).catch(() => {});
      throw error;
    }
  }
  if (!tool || settings.enabled === false || settings.disabledTools?.includes(name)) throw Object.assign(new Error("This tool is unavailable."), { status: 404 });
  if (!allowed(tool, user)) throw Object.assign(new Error("Sign in with the required account to use this tool."), { status: 403 });
  const parsed = tool.schema.safeParse(input || {});
  if (!parsed.success) throw Object.assign(new Error("Please check the tool inputs."), { status: 400 });
  const start = Date.now();
  try {
    const result = await tool.run(parsed.data, { user });
    if (log) await AliaToolRun.create({ userId: user?._id || null, tool: name, outcome: "completed", durationMs: Date.now() - start }).catch(() => {});
    return result;
  } catch (error) {
    if (log) await AliaToolRun.create({ userId: user?._id || null, tool: name, outcome: "failed", durationMs: Date.now() - start }).catch(() => {});
    throw error;
  }
}
async function confirm(action, input, user) {
  const mapping = { save_preference: "prepare_preference", save_follow_up: "prepare_follow_up", create_development_task: "prepare_development_task", create_campaign_draft: "prepare_campaign_draft" };
  if (!user || !mapping[action]) throw Object.assign(new Error("This action requires a signed-in account."), { status: 403 });
  const proposal = await execute(mapping[action], input, user, { log: false });
  const args = proposal.proposal.args;
  let result;
  if (action === "save_preference") {
    result = await AliaMemory.findOneAndUpdate({ userId: user._id }, { $addToSet: { preferences: args.preference } }, { upsert: true, new: true }).lean();
    result = { preferences: result.preferences.slice(-50) };
    if (result.preferences.length === 50) await AliaMemory.updateOne({ userId: user._id }, { $set: { preferences: result.preferences } });
  } else if (action === "create_campaign_draft") {
    const record = args.channel === "push"
      ? await PushCampaign.create({ appId: args.appId, name: args.name, title: args.subject || args.name, body: args.message, audience: "all", sendMode: "draft", status: "draft", createdBy: user._id })
      : await Campaign.create({ name: args.name, type: args.channel, subject: args.subject || args.name, message: args.message, targetAudience: args.audience, status: "draft", createdBy: user._id });
    result = { id: record._id, title: record.name, url: args.channel === "push" ? "/push-notifications" : "/campaigns" };
  } else if (action === "save_follow_up") {
    const record = await CRM.create({ ownerId: user._id, kind: "tracker", title: args.title, dueAt: args.dueAt || null, notes: args.notes || "" });
    result = { id: record._id, title: record.title, url: "/my-crm" };
  } else {
    const task = await Task.create({ taskId: "DD-" + Date.now().toString(36).toUpperCase() + "-" + crypto.randomBytes(3).toString("hex").toUpperCase(), ...args, status: "New", createdBy: user._id,
      activity: [{ actor: user._id, actorName: user.fullName || "Admin", action: "created", field: "status", to: "New" }] });
    result = { taskId: task.taskId, title: task.title, url: "/development-desk" };
  }
  await AliaToolRun.create({ userId: user._id, tool: action, outcome: "confirmed" }).catch(() => {});
  return { completed: true, result };
}
module.exports = { catalogue, execute, confirm, definitions };
