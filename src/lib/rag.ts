/**
 * RAG retrieval utility — works in both Cloudflare Workers and Node.js.
 * Uses plain fetch() only (no native modules) so it is edge-compatible.
 *
 * Flow: query text → Google text-embedding-004 → Qdrant cosine search → context string
 */

const COLLECTION  = "eshfaa-knowledge";
const EMBED_MODEL = "models/gemini-embedding-001";
const TOP_K       = 5;
const MIN_SCORE   = 0.35;

interface QdrantSearchResult {
  result: Array<{
    id: number;
    score: number;
    payload: { text: string; chunkIndex?: number };
  }>;
}

/**
 * Returns a formatted context block to inject into the system prompt,
 * or an empty string if no relevant documents are found / on any error.
 */
export async function retrieveContext(
  query: string,
  googleApiKey: string,
  qdrantUrl: string,
  qdrantApiKey: string,
): Promise<string> {
  try {
    // ── 1. Embed the user query ─────────────────────────────────────────────
    const embedRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/${EMBED_MODEL}:embedContent?key=${googleApiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content: { parts: [{ text: query }] },
          taskType: "RETRIEVAL_QUERY",
        }),
      },
    );

    if (!embedRes.ok) {
      console.error("[RAG] Embedding API failed:", embedRes.status, await embedRes.text().catch(() => ""));
      return "";
    }
    const embedData = await embedRes.json() as { embedding?: { values: number[] } };
    const queryVector = embedData.embedding?.values;
    if (!queryVector?.length) {
      console.error("[RAG] No embedding vector returned");
      return "";
    }

    // ── 2. Search Qdrant ────────────────────────────────────────────────────
    const searchRes = await fetch(
      `${qdrantUrl}/collections/${COLLECTION}/points/search`,
      {
        method: "POST",
        headers: { "api-key": qdrantApiKey, "Content-Type": "application/json" },
        body: JSON.stringify({
          vector: queryVector,
          limit: TOP_K,
          score_threshold: MIN_SCORE,
          with_payload: true,
        }),
      },
    );

    if (!searchRes.ok) {
      console.error("[RAG] Qdrant search failed:", searchRes.status, await searchRes.text().catch(() => ""));
      return "";
    }
    const searchData = await searchRes.json() as QdrantSearchResult;
    const hits = searchData.result ?? [];
    console.log(`[RAG] Qdrant returned ${hits.length} hits (threshold=${MIN_SCORE})`);
    if (!hits.length) return "";

    // ── 3. Format context block ─────────────────────────────────────────────
    const passages = hits
      .filter((h) => h.score >= MIN_SCORE)
      .map((h, i) => `[${i + 1}] ${h.payload.text}`);

    if (!passages.length) return "";

    return (
      "\n\n=== RELEVANT KNOWLEDGE (Hajj/Umrah Health Reference) ===\n" +
      passages.join("\n\n") +
      "\n===\n" +
      "Use the above passages to enrich your answer when relevant. " +
      "Do not fabricate any facts not present in the passages."
    );
  } catch {
    // RAG is always non-critical — never block the chat response
    return "";
  }
}
