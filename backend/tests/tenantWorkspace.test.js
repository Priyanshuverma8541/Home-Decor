const test = require("node:test");
const assert = require("node:assert/strict");
const Tenant = require("../models/Tenant");

test("tenant workspace accepts business-specific service, field, pipeline, and dashboard configuration", () => {
  const tenant = new Tenant({
    name: "Sample business",
    slug: "sample-business",
    workspace: {
      industry: "Education",
      businessType: "Institute",
      goals: ["Improve inquiry follow-up"],
      services: [{ name: "Counselling", enabled: true, sortOrder: 0 }],
      customFields: [{ key: "student_level", label: "Student level", type: "select", options: ["School", "College"] }],
      tags: ["admissions"],
      pipelineStages: [{ name: "Qualified", sortOrder: 1, isClosed: false }],
      dashboardWidgets: ["orders", "enquiries"],
    },
  });

  assert.equal(tenant.validateSync(), undefined);
  assert.equal(tenant.workspace.services[0].name, "Counselling");
  assert.equal(tenant.workspace.customFields[0].options.length, 2);
  assert.deepEqual(tenant.workspace.dashboardWidgets, ["orders", "enquiries"]);
});

test("tenant workspace rejects unknown dashboard widgets and malformed custom field keys", () => {
  const tenant = new Tenant({
    name: "Sample business",
    slug: "sample-business",
    workspace: {
      dashboardWidgets: ["arbitrary-code"],
      customFields: [{ key: "Bad Key", label: "Invalid" }],
    },
  });

  const error = tenant.validateSync();
  assert.ok(error);
  assert.ok(error.errors["workspace.dashboardWidgets.0"]);
  assert.ok(error.errors["workspace.customFields.0.key"]);
});
