/**
 * Prepare conversational replies for display and speech. Keep reference IDs
 * available to the caller as metadata without including them in the reply.
 */
function formatChatReply(value) {
  const original = String(value || "");
  const ids = new Set();
  for (const match of original.matchAll(/\b[SB]\d+\b/gi)) ids.add(match[0].toUpperCase());
  const text = original
    .replace(/\*\*|__/g, "")
    .replace(/\[\s*[SB]\d+(?:\s*[,;]\s*[SB]\d+)*\s*\]|\(\s*[SB]\d+(?:\s*[,;]\s*[SB]\d+)*\s*\)/gi, "")
    .replace(/^[ \t]*(?:sources?|references?)\s*:\s*(?:\[?[SB]\d+\]?\s*[,;]?\s*)+$/gim, "")
    .replace(/^[ \t]*[SB]\d+(?:[ \t,;]+[SB]\d+)*[ \t]*$/gim, "")
    .replace(/^[ \t]*[SB]\d+[ \t]*[:.)-][ \t]*/gim, "")
    .replace(/[ \t]+([,.;!?])/g, "$1")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  return { text, ids };
}
const CHAT_STYLE = "Use warm, natural conversational language. Match the user's language and level of formality, including Hindi or Hinglish when appropriate. Write clear plain sentences without Markdown emphasis, asterisks, or visible source codes such as S1 or S2. Be honest about uncertainty and never invent facts. When source attribution is needed, put reference IDs only on a final line such as 'Sources: S1, S2' for the application to process.";
module.exports = { formatChatReply, CHAT_STYLE };
