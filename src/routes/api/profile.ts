import "@tanstack/react-start";
import { createFileRoute } from "@tanstack/react-router";
import { drizzle } from "drizzle-orm/d1";
import { eq } from "drizzle-orm";
import { userProfile } from "@/db/schema";
import { getCfEnv } from "@/lib/cf-env";
import { getAuth } from "@/lib/auth";

export const Route = createFileRoute("/api/profile")({
  server: {
    handlers: {
      /** Save (upsert) the logged-in user's health profile */
      POST: async ({ request }: { request: Request }) => {
        const env = getCfEnv();
        const auth = getAuth(env.DB);
        const session = await auth.api.getSession({ headers: request.headers });
        if (!session?.user?.id) return new Response("Unauthorized", { status: 401 });

        let body: Record<string, unknown>;
        try { body = (await request.json()) as Record<string, unknown>; }
        catch { return new Response("Invalid JSON", { status: 400 }); }

        const db = drizzle(env.DB);
        const userId = session.user.id;
        const now = new Date();

        const existing = await db
          .select({ id: userProfile.id })
          .from(userProfile)
          .where(eq(userProfile.userId, userId))
          .get();

        const data = {
          userId,
          registrationType: (body.registrationType as string) ?? null,
          age: body.age ? Number(body.age) : null,
          gender: (body.gender as string) ?? null,
          location: (body.location as string) ?? null,
          emergencyContact: (body.emergencyContact as string) ?? null,
          healthConditions: Array.isArray(body.conditions)
            ? JSON.stringify(body.conditions)
            : null,
          mobilityStatus: (body.mobility as string) ?? null,
          diabetesType: (body.diabetesType as string) ?? null,
          medications: (body.medications as string) ?? null,
          allergies: (body.allergies as string) ?? null,
          healthInsurance: (body.healthInsurance as string) ?? null,
          updatedAt: now,
        };

        if (existing) {
          await db.update(userProfile).set(data).where(eq(userProfile.userId, userId));
        } else {
          await db.insert(userProfile).values({
            id: crypto.randomUUID(),
            createdAt: now,
            ...data,
          });
        }

        return new Response(JSON.stringify({ ok: true }), {
          headers: { "Content-Type": "application/json" },
        });
      },

      /** Fetch the logged-in user's health profile */
      GET: async ({ request }: { request: Request }) => {
        const env = getCfEnv();
        const auth = getAuth(env.DB);
        const session = await auth.api.getSession({ headers: request.headers });
        if (!session?.user?.id) return new Response("Unauthorized", { status: 401 });

        const db = drizzle(env.DB);
        const row = await db
          .select()
          .from(userProfile)
          .where(eq(userProfile.userId, session.user.id))
          .get();

        return new Response(JSON.stringify(row ?? null), {
          headers: { "Content-Type": "application/json" },
        });
      },
    },
  },
});
