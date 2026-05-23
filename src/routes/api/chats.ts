import "@tanstack/react-start";
import { createFileRoute } from "@tanstack/react-router";
import { drizzle } from "drizzle-orm/d1";
import { eq, and, desc, asc } from "drizzle-orm";
import { getCfEnv } from "@/lib/cf-env";
import { getAuth } from "@/lib/auth";
import { chatSession, chatMessage } from "@/db/schema";

export const Route = createFileRoute("/api/chats")({
  server: {
    handlers: {
      /** List sessions (GET /api/chats) or get messages for a session (?sessionId=xxx) */
      GET: async ({ request }: { request: Request }) => {
        const env = getCfEnv();
        const auth = getAuth(env.DB);
        const session = await auth.api.getSession({ headers: request.headers });
        if (!session?.user?.id) return new Response("Unauthorized", { status: 401 });

        const db = drizzle(env.DB);
        const url = new URL(request.url);
        const sessionId = url.searchParams.get("sessionId");

        if (sessionId) {
          const messages = await db
            .select()
            .from(chatMessage)
            .where(and(eq(chatMessage.sessionId, sessionId), eq(chatMessage.userId, session.user.id)))
            .orderBy(asc(chatMessage.createdAt))
            .all();
          return Response.json({ messages });
        }

        const sessions = await db
          .select()
          .from(chatSession)
          .where(eq(chatSession.userId, session.user.id))
          .orderBy(desc(chatSession.updatedAt))
          .all();
        return Response.json({ sessions });
      },

      /** Create / delete / rename sessions (POST /api/chats) */
      POST: async ({ request }: { request: Request }) => {
        const env = getCfEnv();
        const auth = getAuth(env.DB);
        const session = await auth.api.getSession({ headers: request.headers });
        if (!session?.user?.id) return new Response("Unauthorized", { status: 401 });

        const db = drizzle(env.DB);
        const now = new Date();
        let body: { action?: string; sessionId?: string; title?: string; role?: string; content?: string };
        try { body = (await request.json()) as typeof body; }
        catch { return new Response("Invalid JSON", { status: 400 }); }

        // ── Create ──────────────────────────────────────────────────────────
        if (body.action === "create") {
          const id = crypto.randomUUID();
          await db.insert(chatSession).values({
            id, userId: session.user.id,
            title: body.title ?? "New Chat",
            createdAt: now, updatedAt: now,
          });
          const row = await db.select().from(chatSession).where(eq(chatSession.id, id)).get();
          return Response.json({ session: row });
        }

        // ── Delete ──────────────────────────────────────────────────────────
        if (body.action === "delete" && body.sessionId) {
          const sid = body.sessionId;
          await db.delete(chatMessage).where(and(eq(chatMessage.sessionId, sid), eq(chatMessage.userId, session.user.id)));
          await db.delete(chatSession).where(and(eq(chatSession.id, sid), eq(chatSession.userId, session.user.id)));
          return Response.json({ ok: true });
        }

        // ── Rename ──────────────────────────────────────────────────────────
        if (body.action === "update_title" && body.sessionId && body.title) {
          await db.update(chatSession)
            .set({ title: body.title, updatedAt: now })
            .where(and(eq(chatSession.id, body.sessionId), eq(chatSession.userId, session.user.id)));
          return Response.json({ ok: true });
        }

        // ── Save partial / stopped message ──────────────────────────────────
        if (body.action === "save_message" && body.sessionId && body.content && body.role) {
          await db.insert(chatMessage).values({
            id: crypto.randomUUID(),
            sessionId: body.sessionId,
            userId: session.user.id,
            role: body.role,
            content: body.content,
            createdAt: now,
          });
          await db.update(chatSession).set({ updatedAt: now })
            .where(and(eq(chatSession.id, body.sessionId), eq(chatSession.userId, session.user.id)));
          return Response.json({ ok: true });
        }

        return new Response("Unknown action", { status: 400 });
      },
    },
  },
});
