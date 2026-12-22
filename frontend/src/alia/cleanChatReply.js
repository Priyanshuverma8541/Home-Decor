export function cleanChatReply(value) {
  return String(value || "")
    .replace(/\*\*|__/g, "")
    .replace(/\[\s*[SB]\d+(?:\s*[,;]\s*[SB]\d+)*\s*\]|\(\s*[SB]\d+(?:\s*[,;]\s*[SB]\d+)*\s*\)/gi, "")
    .replace(/^[ \t]*(?:sources?|references?)\s*:\s*(?:\[?[SB]\d+\]?\s*[,;]?\s*)+$/gim, "")
    .replace(/^[ \t]*[SB]\d+(?:[ \t,;]+[SB]\d+)*[ \t]*$/gim, "")
    .replace(/^[ \t]*[SB]\d+[ \t]*[:.)-][ \t]*/gim, "")
    .replace(/[ \t]+([,.;!?])/g, "$1")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
