const test = require("node:test");
const assert = require("node:assert/strict");
const express = require("express");
const { Form, Workspace, Record } = require("../models/BusinessCRM");
const router = require("../routes/businessCRM");
const id = "64b000000000000000000001";

test("form drafts and published snapshots are independent", () => {
  const form = new Form({ workspaceId: id, draft: { title: "Application", fields: [
    { key: "email", label: "Email", type: "email", required: true },
  ] } });
  form.published = form.draft.toObject();
  form.draft.title = "Updated draft";
  assert.equal(form.published.title, "Application");
  assert.equal(form.validateSync(), undefined);
});

test("published form submissions validate and create a pipeline record", async (t) => {
  const form = new Form({ _id: id, workspaceId: id, version: 1, recordKind: "candidate",
    draft: { title: "Application", fields: [] },
    published: { title: "Application", thankYou: "Received", fields: [
      { key: "name", label: "Name", type: "text", required: true },
      { key: "email", label: "Email", type: "email", required: true },
      { key: "level", label: "Level", type: "select", options: ["Junior", "Senior"] },
    ] } });
  t.mock.method(Form, "findOne", async () => form);
  t.mock.method(Workspace, "exists", async () => ({ _id: id }));
  let created;
  t.mock.method(Record, "exists", async () => null);
  t.mock.method(Record, "create", async (record) => { created = record; return record; });
  const app = express(); app.use(express.json()); app.use("/api", router);
  const server = app.listen(0); t.after(() => server.close());
  const endpoint = "http://127.0.0.1:" + server.address().port + "/api/public/forms/" + id + "/submit";
  const submit = (answers, version = 1) => fetch(endpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ answers, version }) });
  assert.equal((await submit({ name: "A" })).status, 400);
  assert.equal((await submit({ name: "A", email: "a@example.com", level: "Other" })).status, 400);
  assert.equal((await submit({ name: "A", email: "a@example.com" }, 0)).status, 409);
  const response = await submit({ name: "A", email: "a@example.com", level: "Junior" });
  assert.equal(response.status, 201);
  assert.equal((await response.json()).message, "Received");
  assert.equal(created.kind, "candidate");
  assert.equal(created.stage, "New");
  assert.equal(created.details.answers.level, "Junior");
});
