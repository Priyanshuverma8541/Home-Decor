const { generateGeminiContent } = require("./geminiClient");

const providers = {
  gemini: { label: "Google Gemini", configured: () => Boolean(process.env.GEMINI_API_KEY), defaultModel: () => process.env.GEMINI_MODEL || "gemini-3.8-flash" },
  openai: { label: "OpenAI", configured: () => Boolean(process.env.OPENAI_API_KEY), defaultModel: () => process.env.OPENAI_MODEL || "gpt-4.1-mini" },
  anthropic: { label: "Anthropic Claude", configured: () => Boolean(process.env.ANTHROPIC_API_KEY), defaultModel: () => process.env.ANTHROPIC_MODEL || "claude-3-5-haiku-latest" },
};

const providerStatus = () => Object.entries(providers).map(([id, entry]) => ({ id, label: entry.label, configured: entry.configured(), defaultModel: entry.defaultModel() }));
const safeError = (status, code) => Object.assign(new Error("AI provider request failed"), { status, code });

async function generate({ provider = "gemini", model, systemPrompt = "", messages = [], temperature = 0.3, maxOutputTokens = 1000, timeoutMs = 25000 }) {
  const entry = providers[provider];
  if (!entry) throw safeError(400, "PROVIDER_NOT_SUPPORTED");
  if (!entry.configured()) throw safeError(503, "PROVIDER_NOT_CONFIGURED");
  const selectedModel = String(model || entry.defaultModel()).trim().slice(0, 120);
  const safeMessages = messages.filter((item) => ["user", "assistant"].includes(item?.role) && typeof item?.content === "string").slice(-12).map(({ role, content }) => ({ role, content: content.slice(0, 4000) }));
  if (!safeMessages.length) throw safeError(400, "EMPTY_CONVERSATION");
  const tokenLimit = Math.min(4000, Math.max(100, Number(maxOutputTokens) || 1000));
  const temp = Math.min(1, Math.max(0, Number(temperature) || 0));

  if (provider === "gemini") {
    const result = await generateGeminiContent({
      systemInstruction: systemPrompt ? { parts: [{ text: systemPrompt }] } : undefined,
      contents: safeMessages.map((item) => ({ role: item.role === "assistant" ? "model" : "user", parts: [{ text: item.content }] })),
      generationConfig: { temperature: temp, maxOutputTokens: tokenLimit }, timeoutMs, model: selectedModel,
    });
    const text = result.payload?.candidates?.[0]?.content?.parts?.map((part) => part.text || "").join("").trim();
    if (!text) throw safeError(502, "EMPTY_RESPONSE");
    return { text, provider, model: result.model };
  }

  let response;
  if (provider === "openai") {
    const messagesForProvider = [...(systemPrompt ? [{ role: "system", content: systemPrompt }] : []), ...safeMessages];
    response = await fetch("https://api.openai.com/v1/chat/completions", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.OPENAI_API_KEY}` }, body: JSON.stringify({ model: selectedModel, messages: messagesForProvider, temperature: temp, max_tokens: tokenLimit }), signal: AbortSignal.timeout(timeoutMs) });
  } else {
    response = await fetch("https://api.anthropic.com/v1/messages", { method: "POST", headers: { "Content-Type": "application/json", "x-api-key": process.env.ANTHROPIC_API_KEY, "anthropic-version": "2023-06-01" }, body: JSON.stringify({ model: selectedModel, system: systemPrompt, messages: safeMessages, temperature: temp, max_tokens: tokenLimit }), signal: AbortSignal.timeout(timeoutMs) });
  }
  const payload = await response.json().catch(() => null);
  if (!response.ok) throw safeError(response.status, payload?.error?.type || payload?.error?.code || "PROVIDER_ERROR");
  const text = provider === "openai" ? payload?.choices?.[0]?.message?.content?.trim() : payload?.content?.filter((part) => part.type === "text").map((part) => part.text).join("").trim();
  if (!text) throw safeError(502, "EMPTY_RESPONSE");
  return { text, provider, model: selectedModel };
}

module.exports = { generate, providerStatus, providers };
