const test = require("node:test");
const assert = require("node:assert/strict");
const { streamGeminiText } = require("../services/geminiClient");

test("streams visible Gemini text across split SSE events", async () => {
  const originalFetch = global.fetch;
  const originalKey = process.env.GEMINI_API_KEY;
  process.env.GEMINI_API_KEY = "test-key";
  const encoder = new TextEncoder();
  const events = [
    'data: {"candidates":[{"content":{"parts":[{"text":"private","thought":true},{"text":"Hello "}]}}]}\n\n',
    'data: {"candidates":[{"content":{"parts":[{"text":"नमस्ते"}]}}]}\n\n'
  ].join("");
  const bytes = encoder.encode(events);
  global.fetch = async () => ({ ok:true, body:new ReadableStream({
    start(controller) {
      for (let i=0; i<bytes.length; i+=7) controller.enqueue(bytes.slice(i, i+7));
      controller.close();
    }
  }) });
  try {
    let result = "";
    for await (const part of streamGeminiText({ contents:[], model:"test" })) result += part;
    assert.equal(result, "Hello नमस्ते");
  } finally {
    global.fetch = originalFetch;
    if (originalKey === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = originalKey;
  }
});
