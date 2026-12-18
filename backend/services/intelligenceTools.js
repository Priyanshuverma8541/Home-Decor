const Lead = require("../models/Lead");
const Tenant = require("../models/Tenant");
const DevelopmentTask = require("../models/DevelopmentTask");
const { ensureSeeded } = require("./developmentDeskSeed");

const toolDefinitions = [
  { key: "lead_funnel", label: "Lead funnel summary", description: "Counts platform leads by current status." },
  { key: "lead_sources", label: "Lead source mix", description: "Counts leads by recorded source." },
  { key: "follow_up_health", label: "Follow-up health", description: "Counts overdue and upcoming follow-ups." },
  { key: "marketing_consent_health", label: "Marketing consent totals", description: "Counts opted-in platform leads by messaging channel." },
  { key: "workspace_summary", label: "Business workspace summary", description: "Counts tenant workspaces by lifecycle status." },
  { key: "development_task_summary", label: "Development Desk task summary", description: "Reads current Development Desk task counts, project progress, overdue work and high-priority task details. Internal admins only." },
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
    } else if (key === "development_task_summary") {
      await ensureSeeded();
      const now = new Date();
      const [byStatus, byProject, overdue, criticalTasks] = await Promise.all([
        DevelopmentTask.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }, { $sort: { _id: 1 } }]),
        DevelopmentTask.aggregate([{ $group: { _id: "$project", total: { $sum: 1 }, complete: { $sum: { $cond: [{ $in: ["$status", ["Done", "Closed"]] }, 1, 0] } } } }, { $sort: { _id: 1 } }]),
        DevelopmentTask.countDocuments({ dueDate: { $lt: now }, status: { $nin: ["Done", "Closed"] } }),
        DevelopmentTask.find({ priority: { $in: ["Critical", "High"] }, status: { $nin: ["Done", "Closed"] } }).select("taskId title project priority status dueDate completionNotes").sort({ priority: 1, dueDate: 1 }).limit(20).lean(),
      ]);
      results.push({ key, data: { tasksByStatus: byStatus, projectProgress: byProject, overdueTasks: overdue, highPriorityOpenTasks: criticalTasks } });
    }
  }
  return results;
}

module.exports = { toolDefinitions, executeReadOnlyTools };
