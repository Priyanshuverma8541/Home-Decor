// Remove presentation markers that sometimes appear in plain-text model replies.
export function cleanAssistantText(text: string): string {
  return String(text ?? "")
    .replace(/\*\*|__/g, "")
    .replace(/\[\s*s\d+(?:\s*[,;]\s*s\d+)*\s*\]|\(\s*s\d+(?:\s*[,;]\s*s\d+)*\s*\)/gi, "")
    .replace(/^[ \t]*(?:s\d+[ \t]*[:.)-][ \t]*)+/gim, "")
    .replace(/^[ \t]*s\d+(?:[ \t,;]+s\d+)*[ \t]*$/gim, "")
    .replace(/(?:[ \t]+s\d+){2,}(?=[ \t]*(?:$|\n))/gi, "")
    .replace(/\b(?:sources?|references?)\s*:\s*(?:\[?s\d+\]?\s*[,;]?\s*)+$/i, "")
    .replace(/[ \t]+([,.;!?])/g, "$1")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}
