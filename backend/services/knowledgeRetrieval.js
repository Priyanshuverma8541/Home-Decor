const tokenize = (value) => String(value || "").toLowerCase().match(/[a-z0-9]{2,}/g) || [];

function splitIntoChunks(text, maxChars = 1400, overlapChars = 180) {
  const words = String(text || "").replace(/\s+/g, " ").trim().split(" ").filter(Boolean);
  const chunks = [];
  let cursor = 0;
  while (cursor < words.length) {
    let end = cursor, size = 0;
    while (end < words.length && (size + words[end].length + (end > cursor ? 1 : 0) <= maxChars || end === cursor)) { size += words[end].length + (end > cursor ? 1 : 0); end += 1; }
    chunks.push(words.slice(cursor, end).join(" "));
    if (end >= words.length) break;
    let overlap = 0, next = end;
    while (next > cursor + 1 && overlap < overlapChars) { next -= 1; overlap += words[next].length + 1; }
    cursor = Math.max(cursor + 1, next);
  }
  return chunks;
}

function rankKnowledgeSources(documents, query, limit = 8) {
  const queryTerms = [...new Set(tokenize(query))];
  if (!queryTerms.length) return [];
  const chunks = documents.flatMap((document) => splitIntoChunks(document.content).map((content, chunkIndex) => ({ ...document, content, chunkIndex, terms: tokenize(`${document.title} ${content}`) })));
  if (!chunks.length) return [];
  const documentFrequency = new Map();
  for (const chunk of chunks) for (const term of new Set(chunk.terms)) documentFrequency.set(term, (documentFrequency.get(term) || 0) + 1);
  const averageLength = chunks.reduce((sum, chunk) => sum + chunk.terms.length, 0) / chunks.length || 1;
  const scored = chunks.map((chunk) => {
    const counts = new Map();
    for (const term of chunk.terms) counts.set(term, (counts.get(term) || 0) + 1);
    let score = 0;
    for (const term of queryTerms) {
      const tf = counts.get(term) || 0;
      if (!tf) continue;
      const df = documentFrequency.get(term) || 0;
      const inverse = Math.log(1 + (chunks.length - df + 0.5) / (df + 0.5));
      score += inverse * (tf * 2.2) / (tf + 1.2 * (0.25 + 0.75 * chunk.terms.length / averageLength));
    }
    return { ...chunk, score };
  }).filter((item) => item.score > 0).sort((a, b) => b.score - a.score || a.chunkIndex - b.chunkIndex);
  return scored.slice(0, Math.min(12, Math.max(1, limit))).map(({ terms, score, ...item }) => ({ ...item, retrievalScore: Number(score.toFixed(3)) }));
}

module.exports = { tokenize, splitIntoChunks, rankKnowledgeSources };
