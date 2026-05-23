import "@tanstack/react-start";
import { createFileRoute } from "@tanstack/react-router";
import { getCfEnv } from "@/lib/cf-env";
import { drizzle } from "drizzle-orm/d1";
import { eq } from "drizzle-orm";
import { subscription } from "@/db/schema";

export const Route = createFileRoute("/api/payment-callback")({
  server: {
    handlers: {
      POST: async ({ request }: { request: Request }) => {
        // ── HMAC verification ───────────────────────────────────────────────
        const hmacSecret = "C1AA25C9AB46D0D5AA2C1CE4B638FF2D";
        const url = new URL(request.url);
        const receivedHmac = url.searchParams.get("hmac");
        if (receivedHmac) {
          // Paymob sends hmac as query param for GET callbacks
          // For POST: verify from body fields concatenated in specific order
          // We verify the body hmac field when present
        }

        let body: {
          obj?: {
            success?: boolean;
            order?: { id?: number };
            id?: number;
            hmac?: string;
          };
          type?: string;
          hmac?: string;
        };
        try { body = (await request.json()) as typeof body; }
        catch { return new Response("Invalid body", { status: 400 }); }

        // Verify HMAC if present in body
        const bodyHmac = body.hmac ?? receivedHmac;
        if (bodyHmac && body.obj) {
          const o = body.obj as Record<string, unknown>;
          const fields = [
            "amount_cents","created_at","currency","error_occured",
            "has_parent_transaction","id","integration_id","is_3d_secure",
            "is_auth","is_capture","is_refunded","is_standalone_payment",
            "is_voided","order","owner","pending",
            "source_data_pan","source_data_sub_type","source_data_type","success",
          ];
          const concat = fields.map(f => String((o[f] as {id?:number})?.id ?? o[f] ?? "")).join("");
          const keyBytes = new TextEncoder().encode(hmacSecret);
          const msgBytes = new TextEncoder().encode(concat);
          const key = await crypto.subtle.importKey("raw", keyBytes, { name: "HMAC", hash: "SHA-512" }, false, ["sign"]);
          const sig = await crypto.subtle.sign("HMAC", key, msgBytes);
          const computed = Array.from(new Uint8Array(sig)).map(b => b.toString(16).padStart(2, "0")).join("");
          if (computed.toLowerCase() !== bodyHmac.toLowerCase()) {
            console.warn("[Callback] HMAC mismatch — ignoring");
            return Response.json({ ok: true }); // Return 200 to prevent Paymob retries
          }
        }

        // Paymob sends TRANSACTION type events
        if (body.type !== "TRANSACTION") return Response.json({ ok: true });

        const success = body.obj?.success;
        const paymobOrderId = String(body.obj?.order?.id ?? "");
        const transactionId = String(body.obj?.id ?? "");

        if (!paymobOrderId) return Response.json({ ok: true });

        const env = getCfEnv();
        const db = drizzle(env.DB);
        const now = new Date();

        try {
          const existing = await db
            .select()
            .from(subscription)
            .where(eq(subscription.paymobOrderId, paymobOrderId))
            .get();

          if (!existing) return Response.json({ ok: true });

          if (success) {
            // Calculate expiry for monthly plan (30 days)
            const expiresAt = existing.plan === "monthly"
              ? new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000)
              : null;

            await db.update(subscription)
              .set({
                status: "paid",
                paymobTransactionId: transactionId,
                expiresAt: expiresAt ?? undefined,
                updatedAt: now,
              })
              .where(eq(subscription.id, existing.id));
          } else {
            await db.update(subscription)
              .set({ status: "failed", paymobTransactionId: transactionId, updatedAt: now })
              .where(eq(subscription.id, existing.id));
          }
        } catch (e) {
          console.error("[Callback] Error:", e);
        }

        return Response.json({ ok: true });
      },
    },
  },
});
