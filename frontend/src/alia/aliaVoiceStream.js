import { API_BASE_URL } from "../services/api.js";
import { cleanChatReply } from "./cleanChatReply.js";

export async function streamAliaReply(payload, onDelta, signal) {
  const token = localStorage.getItem("sl_token");
  let learningId = "";
  if (payload.saveConversation === true) {
    learningId = localStorage.getItem("sl_ai_learning_id") || globalThis.crypto?.randomUUID?.() || "";
    if (learningId) localStorage.setItem("sl_ai_learning_id", learningId);
  }
  const response = await fetch(API_BASE_URL + "/api/livings-ai/chat", {
    method:"POST", credentials:"include", signal,
    headers:{ "Content-Type":"application/json", ...(token ? { Authorization:"Bearer " + token } : {}) },
    body:JSON.stringify({ ...payload, learningId, stream:true })
  });
  if (!response.ok || !response.body) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.message || "ALIA could not reach the voice service.");
  }
  const reader = response.body.getReader(), decoder = new TextDecoder();
  let buffer = "", final;
  const consume = line => {
    if (!line.trim()) return;
    const event = JSON.parse(line);
    if (event.type === "delta") onDelta(event.text);
    if (event.type === "final") final = event;
    if (event.type === "error") throw new Error(event.message);
  };
  try {
    while (true) {
      const { value, done } = await reader.read();
      buffer += decoder.decode(value, { stream:!done });
      let end;
      while ((end = buffer.indexOf("\n")) >= 0) {
        const line = buffer.slice(0, end); buffer = buffer.slice(end + 1); consume(line);
      }
      if (done) break;
    }
    if (buffer.trim()) consume(buffer);
    if (!final) throw new Error("The voice response ended early. Please try again.");
    return final;
  } finally { reader.releaseLock(); }
}

// Requests that operate on platform records retain the existing tool workflow.
export function needsAliaTools(message) {
  return /\b(order|orders|wallet|balance|cart|my account|my tasks|my crm|business summary|create|publish|delete|update|prepare|schedule|send|open|navigate|find my|show my)\b/i.test(message);
}

export function createSentenceBuffer(onSentence) {
  let pending = "";
  const emit = value => {
    const cleaned = cleanChatReply(value).replace(/\[[SB]\d+\]/gi, "").trim();
    if (cleaned && !/^sources?\s*:/i.test(cleaned)) onSentence(cleaned);
  };
  return {
    push(part) {
      pending += part;
      while (true) {
        const punctuation = /[.!?।](?:\s+|$)/.exec(pending);
        let end = punctuation ? punctuation.index + 1 : 0;
        if (!end && pending.length > 150) end = pending.lastIndexOf(" ", 150);
        if (!end || end < 3) break;
        emit(pending.slice(0, end));
        pending = pending.slice(end).trimStart();
      }
    },
    finish() { emit(pending); pending = ""; }
  };
}
