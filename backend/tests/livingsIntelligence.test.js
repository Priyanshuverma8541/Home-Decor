const test = require("node:test");
const assert = require("node:assert/strict");
const { splitIntoChunks, rankKnowledgeSources } = require("../services/knowledgeRetrieval");
const { fitLogisticRegression, scoreLead } = require("../services/leadScoring");
const { simulateAutomation } = require("../services/automationEngine");

test("RAG chunks long sources and ranks relevant text with a stable source citation", () => {
  const content = `${"General business notes and customer experience. ".repeat(50)}WhatsApp consent requires an explicit customer opt-in before promotional messaging.`;
  const chunks = splitIntoChunks(content, 300, 30);
  assert.ok(chunks.length > 1);
  assert.ok(chunks.every((chunk) => chunk.length <= 300));
  const ranked = rankKnowledgeSources([{ id: "consent-guide", title: "Marketing consent", audience: "internal", sourceLabel: "Policy", sourceUrl: "/privacy", content }], "WhatsApp promotional consent opt-in", 3);
  assert.equal(ranked[0].id, "consent-guide");
  assert.match(ranked[0].content, /explicit customer opt-in/);
});

test("conversion model requires both outcome classes and scores from historical labels", () => {
  const rows = [];
  for (let index = 0; index < 20; index += 1) rows.push({ label: 1, lead: { source: "website", email: `person${index}@example.com`, phone: "1234567890", interestedIn: ["Product"], city: "Kolkata" } });
  for (let index = 0; index < 20; index += 1) rows.push({ label: 0, lead: { source: "admin", city: "Kolkata" } });
  const model = fitLogisticRegression(rows);
  assert.equal(model.ready, true);
  assert.ok(scoreLead(model, { source: "website", email: "person@example.com", interestedIn: ["Product"] }).score > scoreLead(model, { source: "admin" }).score);
  assert.equal(fitLogisticRegression(rows.slice(0, 10)).ready, false);
});

test("automation dry run checks allowlisted conditions and never writes records", async () => {
  const result = await simulateAutomation({
    conditions: [{ field: "source", operator: "equals", value: "website" }, { field: "hasEmail", operator: "equals", value: true }],
    steps: [{ type: "add_lead_tag", value: "new-web-inquiry" }, { type: "set_follow_up", value: 24 }],
  }, { source: "website", email: "person@example.com" });
  assert.equal(result.matches, true);
  assert.deepEqual(result.plannedActions, ["Add the “new-web-inquiry” tag", "Set a follow-up in 24 hour(s)"]);
  const mismatch = await simulateAutomation({ conditions: [{ field: "status", operator: "equals", value: "lost" }], steps: [] }, { status: "new" });
  assert.equal(mismatch.matches, false);
  assert.deepEqual(mismatch.failedConditions, ["status"]);
});
