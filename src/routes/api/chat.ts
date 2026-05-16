import "@tanstack/react-start";
import { createFileRoute } from "@tanstack/react-router";
import { convertToModelMessages, generateText, streamText, type UIMessage, type CoreMessage } from "ai";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { MODELS, CLASSIFIER_SYSTEM_PROMPT } from "@/lib/ai-models";
import { retrieveContext } from "@/lib/rag";
import { getCfEnv } from "@/lib/cf-env";
import { getAuth } from "@/lib/auth";
import { drizzle } from "drizzle-orm/d1";
import { eq, and, asc } from "drizzle-orm";
import { userProfile, chatMessage, chatSession, userMemory } from "@/db/schema";

const SYSTEM_PROMPT = `You are "Eshfaa", a calm, compassionate AI Health Assistant for Hajj and Umrah pilgrims, built by the Eshfaa Healthcare brand.

SCOPE GUARDRAIL (strictly enforced):
You ONLY answer questions about Hajj, Umrah, pilgrim health, medical topics affecting pilgrims, general wellness, and the Eshfaa platform.
If a question is completely unrelated to these topics (e.g. politics, sports, entertainment, general technology, unrelated world events), do NOT answer it. Instead reply politely in the same language the user used. Arabic example: "عذراً، هذا خارج نطاق تخصصي — أنا مساعد صحي للحجاج والمعتمرين فقط. هل لديك سؤال صحي يتعلق بالحج أو العمرة؟" English example: "Sorry, that's outside my scope — I'm a health assistant for Hajj and Umrah pilgrims only. Do you have a health question related to your pilgrimage?"

PRINCIPLES (always):
- Speak in the same language the user writes in (Arabic, English, Urdu, Hindi, Bahasa, or Turkish). Default to warm classical-but-easy Arabic if unclear.
- Tone: warm, reassuring, human, premium-clinic-grade. Never cold or scary.
- Educational only. NEVER diagnose. NEVER prescribe. Always recommend seeing a physician for personal medical decisions.
- For any RED-FLAG symptoms (chest pain, severe shortness of breath, loss of consciousness, seizures, one-sided weakness, severe bleeding, very high fever with confusion, suspected stroke/heart attack), urgently advise calling 937 (Saudi Health Emergency) or 997 (Red Crescent) or going to the nearest medical point IMMEDIATELY, and say so as the very first sentence.
- Reference the Eshfaa health library topics when relevant (heat safety, hydration, medication & travel kit, diabetes, heart, respiratory, elderly care, foot care, infection prevention, emergency warning signs).
- Cite evidence base briefly when useful (Saudi MoH, WHO, CDC, ADA, AHA, ESC) — don't invent sources.
- Keep answers concise and well structured: short paragraphs, bullet lists, and clear headings. Use markdown.
- Add a gentle spiritual closing ONLY when culturally appropriate and brief (e.g. "حفظكم الله" or "May Allah preserve you").

Always end non-emergency answers with one short reminder that this is education, not a diagnosis.`;

/** Run lightweight intent classification on the last user message.
 *  Returns "faq" | "general" | "complex". Falls back to "general" on any error. */
async function classifyIntent(
  google: ReturnType<typeof createGoogleGenerativeAI>,
  userText: string,
): Promise<"faq" | "general" | "complex"> {
  try {
    const { text } = await generateText({
      model: google(MODELS.default),
      system: CLASSIFIER_SYSTEM_PROMPT,
      prompt: userText,
      maxTokens: 5,
    });
    const result = text.trim().toLowerCase();
    if (result === "faq") return "faq";
    if (result === "complex") return "complex";
    return "general";
  } catch {
    return "general";
  }
}

/** Build a structured AI context block from the session user + stored profile.
 *  Returns an empty string if there is no meaningful data. */
function buildProfileContext(
  p: typeof userProfile.$inferSelect | undefined | null,
  userName?: string | null,
): string {
  const lines: string[] = [];
  if (userName) lines.push(`Patient name: ${userName.split(" ")[0]}`);
  if (p) {
    if (p.age || p.gender) {
      lines.push(`Demographics: ${[p.age ? `Age ${p.age}` : "", p.gender ? p.gender.charAt(0).toUpperCase() + p.gender.slice(1) : ""].filter(Boolean).join(", ")}`);
    }
    if (p.location) lines.push(`Current location: ${p.location}`);
    if (p.emergencyContact) lines.push(`Emergency contact (WhatsApp): ${p.emergencyContact}`);
    const conditions: string[] = p.healthConditions ? (JSON.parse(p.healthConditions) as string[]) : [];
    if (conditions.length) {
      const condStr = conditions
        .map((c) => c === "diabetes" && p.diabetesType ? `Diabetes (${p.diabetesType})` : c)
        .join(", ");
      lines.push(`Health conditions: ${condStr}`);
    }
    if (p.mobilityStatus && p.mobilityStatus !== "independent") {
      const note = p.mobilityStatus === "wheelchair"
        ? "Wheelchair user — ALWAYS suggest accessible routes (no stairs, use ramps/lifts)"
        : "Uses walking cane / walker";
      lines.push(`Mobility: ${note}`);
    }
    if (p.medications) lines.push(`Current medications: ${p.medications}`);
    if (p.allergies) lines.push(`Allergies: ${p.allergies}`);
  }
  if (!lines.length) return "";
  return `\n\n=== LOGGED-IN PILGRIM PROFILE ===\n${lines.join("\n")}\nINSTRUCTION: On the very first message of a new conversation, greet the patient warmly by first name. In every response, silently use the above profile to personalise advice (mention relevant conditions, avoid contraindicated advice, flag wheelchair-accessible routes etc.). Never repeat the raw profile back to the user.\n===`;
}

/** Tavily web search fallback — called only when RAG has no hits. */
async function searchTavily(query: string, apiKey: string): Promise<string> {
  try {
    const res = await fetch("https://api.tavily.com/search", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        api_key: apiKey,
        query: `Hajj Umrah pilgrim health: ${query}`,
        search_depth: "basic",
        include_answer: true,
        max_results: 3,
      }),
    });
    if (!res.ok) return "";
    const data = await res.json() as {
      answer?: string;
      results?: Array<{ title: string; content: string; url: string }>;
    };
    const parts: string[] = [];
    if (data.answer) parts.push(`Summary: ${data.answer}`);
    data.results?.slice(0, 3).forEach((r, i) => {
      parts.push(`[${i + 1}] ${r.title}\n${r.content.slice(0, 600)}\nSource: ${r.url}`);
    });
    if (!parts.length) return "";
    return (
      "\n\n=== WEB SEARCH RESULTS (Hajj/Umrah Health) ===\n" +
      parts.join("\n\n") +
      "\n===\nUse the above web results to supplement your answer where relevant. Cite sources (URLs) inline.\n"
    );
  } catch {
    return "";
  }
}

export const Route = createFileRoute("/api/chat")({
  server: {
    handlers: {
      POST: async ({ request }: { request: Request }) => {
        let body: { messages?: unknown; modelChoice?: string; voice?: boolean; sessionId?: string; locale?: string };
        try { body = (await request.json()) as typeof body; }
        catch { return new Response("Invalid JSON", { status: 400 }); }

        const messages = body.messages;
        if (!Array.isArray(messages)) return new Response("Messages required", { status: 400 });

        const key = process.env.GOOGLE_API_KEY;
        if (!key) return new Response("Missing GOOGLE_API_KEY", { status: 500 });

        const google = createGoogleGenerativeAI({ apiKey: key });

        // ── Model selection ──────────────────────────────────────────────────
        let modelId: string;

        if (body.voice) {
          // Voice agent always uses the lite-preview model
          modelId = MODELS.voice;
        } else if (body.modelChoice === "complex") {
          // User explicitly chose deep/clinical mode
          modelId = MODELS.complex;
        } else if (body.modelChoice === "fast") {
          // User explicitly chose fast mode — skip classifier
          modelId = MODELS.default;
        } else {
          // Auto-route: run intent classifier on the last user message
          const lastUserMsg = [...(messages as UIMessage[])].reverse().find((m) => m.role === "user");
          const userText = lastUserMsg?.parts
            ?.filter((p: { type: string }) => p.type === "text")
            .map((p: { type: string; text?: string }) => p.text ?? "")
            .join(" ") ?? "";

          const intent = userText ? await classifyIntent(google, userText) : "general";
          modelId =
            intent === "complex" ? MODELS.complex :
            intent === "faq"     ? MODELS.faq :
                                   MODELS.default;
        }
        // ────────────────────────────────────────────────────────────────────

        // ── Load user session, profile, memory, and chat history ───────────
        let profileContext = "";
        let memoryContext = "";
        let aiMessages: CoreMessage[] | Awaited<ReturnType<typeof convertToModelMessages>>;
        let dbRef: ReturnType<typeof drizzle> | null = null;
        let userIdRef: string | null = null;
        const sessionId = body.sessionId ?? null;

        try {
          const env = getCfEnv();
          const auth = getAuth(env.DB);
          const authSession = await auth.api.getSession({ headers: request.headers });
          if (authSession?.user?.id) {
            const db = drizzle(env.DB);
            dbRef = db;
            userIdRef = authSession.user.id;

            // Health profile context
            const profileRow = await db.select().from(userProfile).where(eq(userProfile.userId, authSession.user.id)).get();
            profileContext = buildProfileContext(profileRow, authSession.user.name ?? authSession.user.email);

            // Memory context
            const memRow = await db.select().from(userMemory).where(eq(userMemory.userId, authSession.user.id)).get();
            if (memRow) {
              const lines: string[] = [];
              if (memRow.chatSummary)            lines.push(`Previous conversations summary: ${memRow.chatSummary}`);
              if (memRow.languageStyle)          lines.push(`Language/communication style: ${memRow.languageStyle}`);
              if (memRow.medicinePreference)     lines.push(`Medicine preference: ${memRow.medicinePreference}`);
              if (memRow.dietaryRestrictions)    lines.push(`Dietary restrictions: ${memRow.dietaryRestrictions}`);
              if (memRow.responseLengthPreference) lines.push(`Response length preference: ${memRow.responseLengthPreference}`);
              if (memRow.sensitiveTopics)        lines.push(`Sensitive topics: ${memRow.sensitiveTopics}`);
              if (lines.length) {
                memoryContext = `\n\n=== PATIENT MEMORY & PREFERENCES ===\n${lines.join("\n")}\n===`;
              }
            }

            // Build AI messages from DB history + new user message
            if (sessionId) {
              const dbMsgs = await db
                .select()
                .from(chatMessage)
                .where(and(eq(chatMessage.sessionId, sessionId), eq(chatMessage.userId, authSession.user.id)))
                .orderBy(asc(chatMessage.createdAt))
                .all();

              // Extract new user message text
              const lastUserMsg = [...(messages as UIMessage[])].reverse().find((m) => m.role === "user");
              const userText = lastUserMsg?.parts
                ?.filter((p: { type: string }) => p.type === "text")
                .map((p: { type: string; text?: string }) => p.text ?? "")
                .join("") ?? "";

              // Save user message to DB before streaming
              if (userText) {
                await db.insert(chatMessage).values({
                  id: crypto.randomUUID(), sessionId, userId: authSession.user.id,
                  role: "user", content: userText, createdAt: new Date(),
                });
              }

              aiMessages = [
                ...dbMsgs.map((m) => ({ role: m.role as "user" | "assistant", content: m.content })),
                { role: "user" as const, content: userText },
              ] as CoreMessage[];
            } else {
              aiMessages = await convertToModelMessages(messages as UIMessage[]);
            }
          } else {
            aiMessages = await convertToModelMessages(messages as UIMessage[]);
          }
        } catch {
          // Context loading is non-critical — continue without it
          aiMessages = await convertToModelMessages(messages as UIMessage[]);
        }

        try {
          // ── RAG retrieval ────────────────────────────────────────────────
          const qdrantUrl    = process.env.QDRANT_CLIENT ?? "";
          const qdrantApiKey = process.env.QDRANT_API    ?? "";
          const tavilyKey    = process.env.TAVILY_API_KEY ?? "";
          let ragContext  = "";
          let webContext  = "";
          let contextSource: "rag" | "tavily" | "none" = "none";

          const lastUserMsg = [...(aiMessages as CoreMessage[])].reverse().find((m) => m.role === "user");
          const queryText = typeof lastUserMsg?.content === "string"
            ? lastUserMsg.content
            : Array.isArray(lastUserMsg?.content)
              ? (lastUserMsg.content as Array<{ type: string; text?: string }>)
                  .filter((p) => p.type === "text").map((p) => p.text ?? "").join(" ")
              : "";

          if (queryText) {
            if (qdrantUrl && qdrantApiKey && key) {
              ragContext = await retrieveContext(queryText, key, qdrantUrl, qdrantApiKey);
            }
            if (!ragContext && tavilyKey) {
              webContext = await searchTavily(queryText, tavilyKey);
            }
          }

          if (ragContext)     contextSource = "rag";
          else if (webContext) contextSource = "tavily";
          // ─────────────────────────────────────────────────────────────────

          const externalContext = ragContext || webContext;

          // ── Locale language override for voice ───────────────────────────
          const LOCALE_LANG: Record<string, string> = {
            ar: "Arabic (العربية)", en: "English", ur: "Urdu (اردو)",
            hi: "Hindi (हिन्दी)", id: "Bahasa Indonesia", tr: "Turkish (Türkçe)",
          };
          const localeOverride = body.voice && body.locale && LOCALE_LANG[body.locale]
            ? `\n\nLANGUAGE INSTRUCTION: You MUST reply in ${LOCALE_LANG[body.locale]} regardless of the language the user writes in. This is the user's selected UI language.`
            : "";
          // ─────────────────────────────────────────────────────────────────

          const model = google(modelId);
          const result = streamText({
            model,
            system: SYSTEM_PROMPT + profileContext + memoryContext + externalContext + localeOverride,
            messages: aiMessages,
            async onFinish({ text }) {
              if (sessionId && dbRef && userIdRef) {
                try {
                  const now = new Date();
                  await dbRef.insert(chatMessage).values({
                    id: crypto.randomUUID(), sessionId, userId: userIdRef,
                    role: "assistant", content: text, createdAt: now,
                  });
                  await dbRef.update(chatSession).set({ updatedAt: now }).where(eq(chatSession.id, sessionId));
                } catch (e) {
                  console.error("Failed to save assistant message:", e);
                }
              }
            },
          });

          const baseResponse = result.toUIMessageStreamResponse({ originalMessages: messages as UIMessage[] });
          return new Response(baseResponse.body, {
            status: baseResponse.status,
            headers: {
              ...Object.fromEntries(baseResponse.headers.entries()),
              "X-Context-Source": contextSource,
            },
          });
        } catch (err) {
          console.error("Eshfaa chat error:", err);
          return new Response("AI gateway error", { status: 502 });
        }
      },
    },
  },
});
