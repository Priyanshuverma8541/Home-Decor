import api, { livingsAIAPI } from "../services/api.js";

export async function aliaConversation(payload) {
  try {
    const { data } = await api.post("/api/alia/assist", payload);
    if (data.handled) return data;
  } catch (error) {
    if (error.response?.status === 503) throw error;
  }
  return (await livingsAIAPI.chat(payload)).data;
}

export async function confirmAliaProposal(proposal) {
  return (await api.post("/api/alia/confirm", { action: proposal.action, args: proposal.args, confirmed: true })).data;
}
