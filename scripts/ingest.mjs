/**
 * One-time ingestion script: parses hiji.docx → chunks → embeds with Google
 * text-embedding-004 → upserts into Qdrant collection "eshfaa-knowledge".
 *
 * Run once (or whenever the document changes):
 *   node scripts/ingest.mjs
 *
 * Requires these env vars (loaded from .dev.vars automatically):
 *   GOOGLE_API_KEY, QDRANT_CLIENT, QDRANT_API
 */

import { readFileSync } from "fs";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";
import mammoth from "mammoth";

// ── Load .dev.vars ────────────────────────────────────────────────────────────
import { config } from "dotenv";
config({ path: resolve(dirname(fileURLToPath(import.meta.url)), "../.dev.vars") });

const GOOGLE_API_KEY = process.env.GOOGLE_API_KEY;
const QDRANT_URL     = process.env.QDRANT_CLIENT;
const QDRANT_API_KEY = process.env.QDRANT_API;
const COLLECTION     = "eshfaa-knowledge";
const EMBED_MODEL    = "models/gemini-embedding-001";
const VECTOR_SIZE    = 3072;
const BATCH_SIZE     = 8;   // embeddings per API call burst
const MAX_CHUNK_CHARS = 1200;

if (!GOOGLE_API_KEY || !QDRANT_URL || !QDRANT_API_KEY) {
  console.error("Missing GOOGLE_API_KEY, QDRANT_CLIENT, or QDRANT_API in .dev.vars");
  process.exit(1);
}

// ── 1. Parse DOCX ─────────────────────────────────────────────────────────────
const docxPath = resolve(dirname(fileURLToPath(import.meta.url)), "../hiji.docx");
console.log("Parsing", docxPath, "…");
const { value: rawText } = await mammoth.extractRawText({ path: docxPath });
console.log(`Extracted ${rawText.length} characters`);

// ── 2. Chunk ──────────────────────────────────────────────────────────────────
function chunkText(text) {
  // Split on double-newlines (paragraph breaks) and filter noise
  const paragraphs = text
    .split(/\n{2,}/)
    .map((p) => p.replace(/\n/g, " ").trim())
    .filter((p) => p.length > 40);

  const chunks = [];
  let current = "";

  for (const para of paragraphs) {
    const candidate = current ? current + "\n\n" + para : para;
    if (candidate.length > MAX_CHUNK_CHARS && current) {
      chunks.push(current.trim());
      current = para;
    } else {
      current = candidate;
    }
  }
  if (current.trim()) chunks.push(current.trim());
  return chunks;
}

const chunks = chunkText(rawText);
console.log(`Created ${chunks.length} chunks`);

// ── 3. Ensure Qdrant collection exists ───────────────────────────────────────
async function ensureCollection() {
  // Check if it exists first
  const checkRes = await fetch(`${QDRANT_URL}/collections/${COLLECTION}`, {
    headers: { "api-key": QDRANT_API_KEY },
  });
  if (checkRes.ok) {
    const data = await checkRes.json();
    if (data.result) {
      console.log(`Collection "${COLLECTION}" already exists — will upsert into it.`);
      return;
    }
  }

  // Create it
  const res = await fetch(`${QDRANT_URL}/collections/${COLLECTION}`, {
    method: "PUT",
    headers: { "api-key": QDRANT_API_KEY, "Content-Type": "application/json" },
    body: JSON.stringify({
      vectors: { size: VECTOR_SIZE, distance: "Cosine" },
    }),
  });
  const data = await res.json();
  if (!res.ok) {
    console.error("Failed to create collection:", data);
    process.exit(1);
  }
  console.log(`Collection "${COLLECTION}" created.`);
}

// ── 4. Embed a single text ────────────────────────────────────────────────────
async function embed(text, taskType = "RETRIEVAL_DOCUMENT") {
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/${EMBED_MODEL}:embedContent?key=${GOOGLE_API_KEY}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        content: { parts: [{ text }] },
        taskType,
      }),
    }
  );
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Embedding API error ${res.status}: ${err}`);
  }
  const data = await res.json();
  return data.embedding.values;
}

// ── 5. Upsert batch into Qdrant ───────────────────────────────────────────────
async function upsertPoints(points) {
  const res = await fetch(`${QDRANT_URL}/collections/${COLLECTION}/points`, {
    method: "PUT",
    headers: { "api-key": QDRANT_API_KEY, "Content-Type": "application/json" },
    body: JSON.stringify({ points }),
  });
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Qdrant upsert error ${res.status}: ${err}`);
  }
  return res.json();
}

// ── 6. Run ingestion ──────────────────────────────────────────────────────────
await ensureCollection();

let totalUpserted = 0;
for (let i = 0; i < chunks.length; i += BATCH_SIZE) {
  const batch = chunks.slice(i, i + BATCH_SIZE);
  const points = [];

  for (let j = 0; j < batch.length; j++) {
    const idx = i + j;
    const vector = await embed(batch[j]);
    points.push({
      id: idx,
      vector,
      payload: {
        text: batch[j],
        chunkIndex: idx,
        source: "hiji.docx",
      },
    });
    process.stdout.write(`\r  Embedding chunk ${idx + 1} / ${chunks.length} …`);
  }

  await upsertPoints(points);
  totalUpserted += points.length;
}

console.log(`\n\nDone! Upserted ${totalUpserted} chunks into "${COLLECTION}".`);
console.log("You can now restart the dev server and RAG will be active.");
