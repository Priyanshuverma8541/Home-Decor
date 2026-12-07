const Automation = require("../models/SmartAutomation");
const AutomationRun = require("../models/AutomationRun");
const Lead = require("../models/Lead");

const evaluateCondition = (lead, condition) => {
  const actual = condition.field === "hasEmail" ? Boolean(lead.email) : condition.field === "hasPhone" ? Boolean(lead.phone) : condition.field === "marketingConsent" ? Boolean(lead.marketingConsent?.granted) : lead[condition.field];
  const matches = String(actual ?? "").toLowerCase() === String(condition.value ?? "").toLowerCase();
  return condition.operator === "not_equals" ? !matches : matches;
};
const describeAction = (step) => step.type === "add_lead_tag" ? `Add the “${step.value}” tag` : step.type === "set_follow_up" ? `Set a follow-up in ${step.value} hour(s)` : `Set lead status to ${step.value}`;

async function simulateAutomation(automation, lead) {
  const failedConditions = (automation.conditions || []).filter((condition) => !evaluateCondition(lead, condition));
  return { matches: failedConditions.length === 0, failedConditions: failedConditions.map((condition) => condition.field), plannedActions: (automation.steps || []).map(describeAction) };
}

async function runAutomationForLead(automation, lead) {
  const preview = await simulateAutomation(automation, lead);
  const startedAt = new Date();
  if (!preview.matches) return AutomationRun.create({ automationId: automation._id, tenantId: lead.tenantId || null, trigger: automation.trigger, recordType: "lead", recordId: lead._id, status: "skipped", reason: `Conditions did not match: ${preview.failedConditions.join(", ")}`, actionsApplied: 0, startedAt, finishedAt: new Date() });
  const update = {};
  const tags = [...new Set(lead.tags || [])];
  for (const step of automation.steps || []) {
    if (step.type === "add_lead_tag" && !tags.includes(step.value)) tags.push(step.value);
    if (step.type === "set_follow_up") update.nextFollowUpAt = new Date(Date.now() + Number(step.value) * 60 * 60 * 1000);
    if (step.type === "set_lead_status") update.status = step.value;
  }
  if ((automation.steps || []).some((step) => step.type === "add_lead_tag")) update.tags = tags;
  try {
    if (Object.keys(update).length) await Lead.updateOne({ _id: lead._id, tenantId: lead.tenantId || null }, { $set: update });
    return AutomationRun.create({ automationId: automation._id, tenantId: lead.tenantId || null, trigger: automation.trigger, recordType: "lead", recordId: lead._id, status: "success", reason: "Allowlisted actions completed.", actionsApplied: automation.steps.length, startedAt, finishedAt: new Date() });
  } catch (error) {
    return AutomationRun.create({ automationId: automation._id, tenantId: lead.tenantId || null, trigger: automation.trigger, recordType: "lead", recordId: lead._id, status: "failed", reason: "An action could not be saved.", actionsApplied: 0, startedAt, finishedAt: new Date() }).catch(() => null);
  }
}

async function onLeadCreated(lead) {
  try {
    const automations = await Automation.find({ tenantId: lead.tenantId || null, trigger: "lead.created", status: "active" }).limit(100).lean();
    for (const automation of automations) await runAutomationForLead(automation, lead);
  } catch (error) {
    console.error("LivingsAI automation trigger failed", { name: error?.name || "Error" });
  }
}

module.exports = { evaluateCondition, simulateAutomation, runAutomationForLead, onLeadCreated, describeAction };
