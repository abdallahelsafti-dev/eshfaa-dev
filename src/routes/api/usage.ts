import "@tanstack/react-start";
import { createFileRoute } from "@tanstack/react-router";
import { drizzle } from "drizzle-orm/d1";
import { getCfEnv } from "@/lib/cf-env";
import { getAuth } from "@/lib/auth";
import { getUserTier, getUsageSummary, getTopupHistory } from "@/lib/usage";
import { TIER_LIMITS } from "@/lib/tier-limits";

/**
 * GET /api/usage
 * Returns current period usage + caps for the logged-in user.
 * Used by the profile page, usage bars, and the upgrade modal.
 */
export const Route = createFileRoute("/api/usage")({
  server: {
    handlers: {
      GET: async ({ request }: { request: Request }) => {
        try {
          const env = getCfEnv();
          const auth = getAuth(env.DB);
          const authSession = await auth.api.getSession({ headers: request.headers });

          if (!authSession?.user?.id) {
            return Response.json({
              tier: "anon",
              limits: TIER_LIMITS.anon,
              usage: null,
              authenticated: false,
            });
          }

          const db = drizzle(env.DB);
          const tier = await getUserTier(db, authSession.user.id);
          const [usage, recentTopups] = await Promise.all([
            getUsageSummary(db, authSession.user.id, tier),
            getTopupHistory(db, authSession.user.id),
          ]);

          return Response.json({
            tier,
            limits: TIER_LIMITS[tier],
            usage,
            recentTopups,
            authenticated: true,
          });
        } catch (e) {
          console.error("[Usage] Failed:", e);
          return new Response(
            JSON.stringify({ error: "Failed to fetch usage" }),
            { status: 500, headers: { "Content-Type": "application/json" } },
          );
        }
      },
    },
  },
});
