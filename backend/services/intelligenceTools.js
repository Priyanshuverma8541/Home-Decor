const Lead = require("../models/Lead");
const Tenant = require("../models/Tenant");

const toolDefinitions = [
  { key: "lead_funnel", label: "Lead funnel summary", description: "Counts platform leads by current status." },
  { key: "lead_sources", label: "Lead source mix", description: "Counts leads by recorded source." },
  { key: "follow_up_health", label: "Follow-up health", description: "Counts overdue and upcoming follow-ups." },
  { key: "marketing_consent_health", label: "Marketing consent totals", description: "Counts opted-in platform leads by messaging channel." },
  { key: "workspace_summary", label: "Business workspace summary", description: "Counts tenant workspaces by lifecycle status." },
];

async function executeReadOnlyTools(toolKeys = []) {
  const tools = [...new Set(toolKeys)].filter((key) => toolDefinitions.some((tool) => tool.key === key));
  const results = [];
  for (const key of tools) {
    if (key === "lead_funnel") {
      const funnel = await Lead.aggregate([{ $match: { tenantId: null } }, { $group: { _id: "$status", count: { $sum: 1 } } }, { $sort: { _id: 1 } }]);
      results.push({ key, data: { leadCountsByStatus: funnel } });
    } else if (key === "lead_sources") {
      const sources = await Lead.aggregate([{ $match: { tenantId: null } }, { $group: { _id: "$source", count: { $sum: 1 } } }, { $sort: { count: -1 } }, { $limit: 12 }]);
      results.push({ key, data: { leadCountsBySource: sources } });
    } else if (key === "follow_up_health") {
      const now = new Date(), week = new Date(now.getTime() + 7 * 86400000), openStatus = { $nin: ["converted", "lost"] };
      const [overdue, upcoming] = await Promise.all([Lead.countDocuments({ tenantId: null, status: openStatus, nextFollowUpAt: { $lt: now } }), Lead.countDocuments({ tenantId: null, status: openStatus, nextFollowUpAt: { $gte: now, $lte: week } })]);
      results.push({ key, data: { overdueFollowUps: overdue, followUpsNext7Days: upcoming } });
    } else if (key === "marketing_consent_health") {
      const consent = await Lead.aggregate([{ $match: { tenantId: null, "marketingConsent.granted": true } }, { $unwind: "$marketingConsent.channels" }, { $group: { _id: "$marketingConsent.channels", contacts: { $sum: 1 } } }, { $sort: { _id: 1 } }]);
      results.push({ key, data: { consentedContactsByChannel: consent } });
    } else if (key === "workspace_summary") {
      const workspaces = await Tenant.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }, { $sort: { _id: 1 } }]);
      results.push({ key, data: { businessWorkspacesByStatus: workspaces } });
    }
  }
  return results;
}

module.exports = { toolDefinitions, executeReadOnlyTools };
