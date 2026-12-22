import api, { livingsAIAPI } from "../services/api.js";
import { cleanChatReply } from "./cleanChatReply.js";

export async function aliaConversation(payload) {
  try {
    const { data } = await api.post("/api/alia/assist", payload);
    if (data.handled) return { ...data, answer: cleanChatReply(data.answer) };
  } catch (error) {
    if (error.response?.status === 503) throw error;
  }
  const data = (await livingsAIAPI.chat(payload)).data;
  return { ...data, answer: cleanChatReply(data.answer) };
}

export async function confirmAliaProposal(proposal) {
  return (await api.post("/api/alia/confirm", { action: proposal.action, args: proposal.args, confirmed: true })).data;
}
