import "@tanstack/react-start";
import { createFileRoute } from "@tanstack/react-router";
import { drizzle } from "drizzle-orm/d1";
import { getCfEnv } from "@/lib/cf-env";
import { getAuth } from "@/lib/auth";
import { validatePromoCode } from "@/lib/promo";

/**
 * POST /api/promo-validate
 * Body: { code: string, plan?: "monthly" | "annual" | "lifetime" }
 *
 * Returns 200 { valid, promoCode?, reason?, message? }
 * (never 4xx — UI shows the message either way)
 *
 * Requires auth. Doesn't write anything — only checks.
 */
export const Route = createFileRoute("/api/promo-validate")({
  server: {
    handlers: {
      POST: async ({ request }: { request: Request }) => {
        const env = getCfEnv();
        const auth = getAuth(env.DB);
        const session = await auth.api.getSession({ headers: request.headers });
        if (!session?.user?.id) return new Response("Unauthorized", { status: 401 });

        let body: { code?: string; plan?: string };
        try { body = (await request.json()) as typeof body; }
        catch { return new Response("Invalid body", { status: 400 }); }

        if (!body.code) {
          return Response.json({ valid: false, reason: "code_not_found", message: "أدخل رمز خصم" });
        }

        const db = drizzle(env.DB);
        const result = await validatePromoCode(
          db,
          session.user.id,
          body.code,
          body.plan ?? null,
        );
        return Response.json(result);
      },
    },
  },
});
