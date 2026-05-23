/**
 * Ingest top 5 authoritative Hajj health websites into Qdrant.
 * Fetches each URL → strips HTML → Gemini filters medical content → embed → store.
 *
 * Run: node scripts/ingest-web.mjs
 */

import { config } from "dotenv";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";

config({ path: resolve(dirname(fileURLToPath(import.meta.url)), "../.dev.vars") });

const GOOGLE_API_KEY = process.env.GOOGLE_API_KEY;
const QDRANT_URL     = process.env.QDRANT_CLIENT;
const QDRANT_API_KEY = process.env.QDRANT_API;
const TAVILY_KEY     = process.env.TAVILY_API_KEY;
const COLLECTION     = "eshfaa-knowledge";
const EMBED_MODEL    = "models/gemini-embedding-001";
const GEMINI_MODEL   = "gemini-3-flash-preview";
const VECTOR_SIZE    = 3072;

if (!GOOGLE_API_KEY || !QDRANT_URL || !QDRANT_API_KEY) {
  console.error("Missing env vars"); process.exit(1);
}

// ── Sources ───────────────────────────────────────────────────────────────────

const SOURCES = [
  // Direct fetch (static HTML sites)
  {
    name: "CDC Yellow Book — Hajj & Umrah",
    url: "https://www.cdc.gov/yellow-book/hcp/africa-middle-east/saudi-arabia-hajj-and-umrah-pilgrimages.html",
    lang: "en", method: "fetch",
  },
  {
    name: "NaTHNaC UK — Hajj & Umrah Factsheet",
    url: "https://travelhealthpro.org.uk/factsheet/19/hajj-and-umrah",
    lang: "en", method: "fetch",
  },
  {
    name: "WHO EMRO — Hajj Health Safety",
    url: "https://www.emro.who.int/cpi/programmes/umrah-hajj-safety.html",
    lang: "en", method: "fetch",
  },
  // Tavily (JS-rendered sites that block direct fetch)
  {
    name: "Saudi MOH Pilgrim Health",
    query: "Saudi Ministry of Health Hajj pilgrim health requirements vaccinations heat illness chronic disease",
    lang: "en", method: "tavily",
  },
  {
    name: "Nusuk Official Hajj Health Guidelines",
    query: "Nusuk Hajj health guidelines vaccination requirements heat safety dehydration chronic disease pilgrims",
    lang: "en", method: "tavily",
  },
];

// ── Prompts ───────────────────────────────────────────────────────────────────

const FILTER_SYSTEM = `You are a medical content curator for an AI health assistant serving Hajj and Umrah pilgrims.

From the raw webpage text, extract ONLY content that is directly medically relevant for pilgrims.

INCLUDE:
- Vaccination requirements (mandatory & recommended) for Hajj/Umrah
- Heat illness, heat stroke — prevention, symptoms, treatment
- Dehydration and hydration advice
- Chronic disease management (diabetes, heart disease, hypertension, respiratory)
- Elderly pilgrim health and safety
- Infection prevention and hygiene
- Food and water safety
- Medication management during travel
- Emergency warning signs requiring immediate help
- Emergency numbers (937, 997, 911) and services in Saudi Arabia
- MERS-CoV and respiratory infection precautions
- Pre-travel medical preparation advice

EXCLUDE:
- Navigation menus, headers, footers, cookie notices, legal disclaimers
- General travel info (visas, hotels, transport) not related to health
- News articles not about health topics
- Country-specific content irrelevant to pilgrimage health
- Advertising or promotional content

FORMAT: Clean flowing text organized by health topic. Be comprehensive but concise.
If truly no relevant medical content exists in the text, return exactly: NO_MEDICAL_CONTENT`;

// ── Helpers ───────────────────────────────────────────────────────────────────

function stripHtml(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<nav[\s\S]*?<\/nav>/gi, "")
    .replace(/<header[\s\S]*?<\/header>/gi, "")
    .replace(/<footer[\s\S]*?<\/footer>/gi, "")
    .replace(/<aside[\s\S]*?<\/aside>/gi, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/\s{2,}/g, " ")
    .trim();
}

function chunkText(text, maxLen = 800) {
  // Split on sentence boundaries, build chunks up to maxLen chars
  const sentences = text.match(/[^.!?]+[.!?]+/g) ?? [text];
  const chunks = [];
  let current = "";
  for (const s of sentences) {
    if ((current + s).length > maxLen && current) {
      chunks.push(current.trim());
      current = s;
    } else {
      current += s;
    }
  }
  if (current.trim()) chunks.push(current.trim());
  return chunks.filter(c => c.length > 80); // skip tiny fragments
}

async function fetchViaTavily(query) {
  const res = await fetch("https://api.tavily.com/search", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      api_key: TAVILY_KEY,
      query,
      search_depth: "advanced",
      include_raw_content: true,
      max_results: 5,
    }),
  });
  if (!res.ok) throw new Error(`Tavily ${res.status}`);
  const data = await res.json();
  const parts = (data.results ?? [])
    .map(r => `${r.title}:\n${r.raw_content ?? r.content ?? ""}`)
    .join("\n\n");
  return parts.slice(0, 20000);
}

async function fetchPage(url) {
  const res = await fetch(url, {
    headers: {
      "User-Agent": "Mozilla/5.0 (compatible; EshfaaHealthBot/1.0; +https://hajj.eshfaa.com)",
      "Accept": "text/html,application/xhtml+xml",
      "Accept-Language": "en-US,en;q=0.9,ar;q=0.8",
    },
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return stripHtml(await res.text()).slice(0, 20000); // cap at 20k chars
}

async function filterWithGemini(rawText, sourceName) {
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${GOOGLE_API_KEY}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: FILTER_SYSTEM }] },
        contents: [{
          role: "user",
          parts: [{ text: `Source: ${sourceName}\n\nRaw webpage text:\n\n${rawText}` }],
        }],
        generationConfig: { maxOutputTokens: 2000, temperature: 0.1 },
      }),
    }
  );
  if (!res.ok) throw new Error(`Gemini ${res.status}: ${await res.text()}`);
  const data = await res.json();
  return data.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
}

async function embed(text) {
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/${EMBED_MODEL}:embedContent?key=${GOOGLE_API_KEY}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        content: { parts: [{ text }] },
        taskType: "RETRIEVAL_DOCUMENT",
      }),
    }
  );
  if (!res.ok) throw new Error(`Embed ${res.status}`);
  return (await res.json()).embedding.values;
}

async function upsertPoints(points) {
  const res = await fetch(`${QDRANT_URL}/collections/${COLLECTION}/points`, {
    method: "PUT",
    headers: { "api-key": QDRANT_API_KEY, "Content-Type": "application/json" },
    body: JSON.stringify({ points }),
  });
  if (!res.ok) throw new Error(`Upsert ${res.status}: ${await res.text()}`);
}

// ── Main ──────────────────────────────────────────────────────────────────────

// Get current point count to avoid ID collisions
const colRes = await fetch(`${QDRANT_URL}/collections/${COLLECTION}`, {
  headers: { "api-key": QDRANT_API_KEY },
});
const col = await colRes.json();
let nextId = (col?.result?.points_count ?? 0) + 1;
console.log(`Collection has ${nextId - 1} existing points. Starting from ID ${nextId}.\n`);

const allPoints = [];

for (const source of SOURCES) {
  console.log(`\n📥 Processing: ${source.name}`);
  console.log(`   URL: ${source.url}`);

  // Step 1: Fetch (direct or via Tavily)
  let rawText;
  try {
    if (source.method === "tavily") {
      rawText = await fetchViaTavily(source.query);
    } else {
      rawText = await fetchPage(source.url);
    }
    if (rawText.length < 100) throw new Error("Too little content returned");
    console.log(`   ✅ Fetched ${rawText.length.toLocaleString()} chars of text`);
  } catch (e) {
    console.error(`   ❌ Fetch failed: ${e.message} — skipping`);
    continue;
  }

  // Step 2: LLM filter
  let filtered;
  try {
    filtered = await filterWithGemini(rawText, source.name);
    if (filtered === "NO_MEDICAL_CONTENT" || filtered.trim().length < 100) {
      console.log(`   ⚠️  No medical content extracted — skipping`);
      continue;
    }
    console.log(`   ✅ Gemini extracted ${filtered.length.toLocaleString()} chars of medical content`);
  } catch (e) {
    console.error(`   ❌ Gemini filter failed: ${e.message} — skipping`);
    continue;
  }

  // Step 3: Chunk
  const chunks = chunkText(filtered);
  console.log(`   📦 Created ${chunks.length} chunks`);

  // Step 4: Embed each chunk
  for (let i = 0; i < chunks.length; i++) {
    try {
      process.stdout.write(`   Embedding chunk ${i + 1}/${chunks.length} … `);
      const vector = await embed(`[${source.name}] ${chunks[i]}`);
      allPoints.push({
        id: nextId++,
        vector,
        payload: {
          text: `[${source.name}] ${chunks[i]}`,
          source: source.name,
          url: source.url,
          lang: source.lang,
          section: "web",
        },
      });
      console.log("done");
      await new Promise(r => setTimeout(r, 200)); // rate limit
    } catch (e) {
      console.error(`failed: ${e.message}`);
    }
  }
}

// Step 5: Upsert all points
if (allPoints.length === 0) {
  console.log("\n⚠️  No points to upsert.");
} else {
  console.log(`\n📤 Upserting ${allPoints.length} points into Qdrant…`);
  for (let i = 0; i < allPoints.length; i += 20) {
    const batch = allPoints.slice(i, i + 20);
    await upsertPoints(batch);
    console.log(`   Batch ${Math.floor(i / 20) + 1} done (${batch.length} points)`);
  }
  console.log(`\n✅ Done! Added ${allPoints.length} web chunks. Total in collection: ~${nextId - 1}`);
}
