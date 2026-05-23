import "@tanstack/react-start";
import { createFileRoute } from "@tanstack/react-router";
import { drizzle } from "drizzle-orm/d1";
import { getCfEnv } from "@/lib/cf-env";
import { getAuth } from "@/lib/auth";
import { validatePromoCode } from "@/lib/promo";
import { getClientIP } from "@/lib/anonymous-session";

/**
 * POST /api/promo-validate
 * Body: { code: string, plan?: "monthly" | "annual" | "lifetime" }
 *
 * Returns 200 { valid, promoCode?, reason?, message? }
 * (never 4xx for normal "invalid code" responses — UI shows the message either way)
 *
 * Requires auth. Doesn't write anything DB-wise — only checks.
 *
 * ── Anti-brute-force ────────────────────────────────────────────────────────
 * Failed attempts are tracked in the ANON_USAGE KV namespace by IP. After
 * MAX_FAILS within RATE_WINDOW_SECONDS, the IP is rate-limited and gets a
 * "try again later" response without hitting the DB. Successful validations
 * clear the counter.
 */

const MAX_FAILS = 10;
const RATE_WINDOW_SECONDS = 60 * 60; // 1 hour rolling window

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

        // ── IP rate limit (KV-backed). Best-effort: if KV not bound, skip. ─────
        const ip = getClientIP(request);
        const kv = (env as unknown as { ANON_USAGE?: KVNamespace }).ANON_USAGE;
        const ipKey = ip && ip !== "unknown" ? `promo-fail:${ip}` : null;

        if (kv && ipKey) {
          try {
            const raw = await kv.get(ipKey);
            const fails = raw ? Number(raw) : 0;
            if (fails >= MAX_FAILS) {
              return Response.json({
                valid: false,
                reason: "rate_limited",
                message: "تم تجاوز عدد المحاولات المسموح بها. يرجى المحاولة بعد ساعة.",
              });
            }
          } catch {
            // KV read failure → fail open (let request through, log silently)
          }
        }

        const db = drizzle(env.DB);
        const result = await validatePromoCode(
          db,
          session.user.id,
          body.code,
          body.plan ?? null,
        );

        // ── Track failures / clear on success ─────────────────────────────────
        // Don't penalize "already_redeemed" or "not_first_subscription" — those
        // mean the code IS valid, the user just can't redeem it. Only count
        // "code not found / inactive / exhausted" (real attack signals).
        if (kv && ipKey) {
          try {
            if (!result.valid && (
              result.reason === "code_not_found" ||
              result.reason === "code_inactive" ||
              result.reason === "code_exhausted"
            )) {
              const raw = await kv.get(ipKey);
              const fails = raw ? Number(raw) : 0;
              await kv.put(ipKey, String(fails + 1), { expirationTtl: RATE_WINDOW_SECONDS });
            } else if (result.valid) {
              // Clear counter on success
              await kv.delete(ipKey);
            }
          } catch {
            // ignore KV write failures
          }
        }

        return Response.json(result);
      },
    },
  },
});
