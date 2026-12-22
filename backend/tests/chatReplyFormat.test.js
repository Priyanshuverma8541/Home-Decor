const test = require("node:test");
const assert = require("node:assert/strict");
const { formatChatReply } = require("../services/chatReplyFormat");

test("removes markup and source codes while retaining reference metadata", () => {
  const result = formatChatReply("**Hello!** You can browse jobs [S1].\nSources: S1, S2");
  assert.equal(result.text, "Hello! You can browse jobs.");
  assert.deepEqual([...result.ids], ["S1", "S2"]);
});

test("preserves useful numbers and natural language", () => {
  assert.equal(formatChatReply("There are **3** options (B2).").text, "There are 3 options.");
  assert.equal(formatChatReply("Metro line 2 has several stops.").text, "Metro line 2 has several stops.");
  assert.equal(formatChatReply("Namaste, aap kis topic par help chahte hain?").text, "Namaste, aap kis topic par help chahte hain?");
});

test("frontend cleanup matches backend for older responses", async () => {
  const { cleanChatReply } = await import("../../frontend/src/alia/cleanChatReply.js");
  const input = "**Hello** [S1].\nSources: S1, S2";
  assert.equal(cleanChatReply(input), formatChatReply(input).text);
});
