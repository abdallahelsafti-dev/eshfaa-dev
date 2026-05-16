import "@tanstack/react-start";
import { createFileRoute } from "@tanstack/react-router";
import { drizzle } from "drizzle-orm/d1";
import { eq, desc } from "drizzle-orm";
import { getCfEnv } from "@/lib/cf-env";
import { getAuth } from "@/lib/auth";
import { userMemory, chatMessage } from "@/db/schema";
import { generateText } from "ai";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { MODELS } from "@/lib/ai-models";

const MEMORY_SYSTEM_PROMPT = `You are updating a persistent memory record for the Eshfaa health AI assistant.
Analyze the provided recent conversation and update all fields.
Return ONLY valid JSON — no markdown fences, no extra text.
Schema:
{
  "chatSummary": "Concise summary of health topics discussed, concerns raised, advice given. Max 400 chars.",
  "languageStyle": "Detected language and communication style (e.g. 'Arabic, formal', 'English, casual'). Max 80 chars.",
  "medicinePreference": "Detected preference for modern/traditional/herbal medicine, or null. Max 80 chars.",
  "dietaryRestrictions": "Mentioned dietary restrictions or food requirements, or null. Max 80 chars.",
  "responseLengthPreference": "brief or detailed — based on how engaged the user is with long explanations.",
  "sensitiveTopics": "Topics needing extra care, or null. Max 100 chars."
}`;

export const Route = createFileRoute("/api/memory")({
  server: {
    handlers: {
      /** Return current memory for the logged-in user */
      GET: async ({ request }: { request: Request }) => {
        const env = getCfEnv();
        const auth = getAuth(env.DB);
        const session = await auth.api.getSession({ headers: request.headers });
        if (!session?.user?.id) return new Response("Unauthorized", { status: 401 });

        const db = drizzle(env.DB);
        const memory = await db.select().from(userMemory).where(eq(userMemory.userId, session.user.id)).get();
        return Response.json({ memory: memory ?? null });
      },

      /** Regenerate memory from recent messages (called by client every 10 messages) */
      POST: async ({ request }: { request: Request }) => {
        const env = getCfEnv();
        const auth = getAuth(env.DB);
        const session = await auth.api.getSession({ headers: request.headers });
        if (!session?.user?.id) return new Response("Unauthorized", { status: 401 });

        const apiKey = process.env.GOOGLE_API_KEY;
        if (!apiKey) return new Response("Missing API key", { status: 500 });

        const db = drizzle(env.DB);

        // Load last 50 messages across all sessions
        const recent = await db
          .select()
          .from(chatMessage)
          .where(eq(chatMessage.userId, session.user.id))
          .orderBy(desc(chatMessage.createdAt))
          .limit(50)
          .all();

        if (!recent.length) return Response.json({ ok: true, skipped: true });

        const conversationText = [...recent].reverse()
          .map((m) => `${m.role === "user" ? "Patient" : "Eshfaa"}: ${m.content}`)
          .join("\n");

        const google = createGoogleGenerativeAI({ apiKey });

        try {
          const { text } = await generateText({
            model: google(MODELS.faq),
            system: MEMORY_SYSTEM_PROMPT,
            prompt: `Recent conversations:\n\n${conversationText}`,
            maxTokens: 400,
          });

          const cleaned = text.trim().replace(/^```json\n?/, "").replace(/\n?```$/, "");
          const parsed = JSON.parse(cleaned) as {
            chatSummary?: string;
            languageStyle?: string;
            medicinePreference?: string;
            dietaryRestrictions?: string;
            responseLengthPreference?: string;
            sensitiveTopics?: string;
          };

          const now = new Date();
          const existing = await db.select().from(userMemory).where(eq(userMemory.userId, session.user.id)).get();

          if (existing) {
            await db.update(userMemory)
              .set({ ...parsed, totalMessageCount: recent.length, updatedAt: now })
              .where(eq(userMemory.userId, session.user.id));
          } else {
            await db.insert(userMemory).values({
              id: crypto.randomUUID(),
              userId: session.user.id,
              ...parsed,
              totalMessageCount: recent.length,
              updatedAt: now,
            });
          }

          return Response.json({ ok: true });
        } catch (err) {
          console.error("Memory update error:", err);
          return Response.json({ ok: false });
        }
      },
    },
  },
});
