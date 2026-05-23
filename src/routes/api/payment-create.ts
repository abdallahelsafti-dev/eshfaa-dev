import "@tanstack/react-start";
import { createFileRoute } from "@tanstack/react-router";
import { getCfEnv } from "@/lib/cf-env";
import { getAuth } from "@/lib/auth";
import { drizzle } from "drizzle-orm/d1";
import { subscription } from "@/db/schema";

const PAYMOB_BASE = "https://ksa.paymob.com";
const INTEGRATION_ID = 17259;
const IFRAME_ID = 10394;

const PLANS = {
  monthly:  { name: "Premium Medical — Monthly",  amountCents: 4900,  currency: "SAR" },
  lifetime: { name: "Lifetime Chatbot Access",     amountCents: 49900, currency: "SAR" },
} as const;

export const Route = createFileRoute("/api/payment-create")({
  server: {
    handlers: {
      POST: async ({ request }: { request: Request }) => {
        const env = getCfEnv();
        const auth = getAuth(env.DB);
        const session = await auth.api.getSession({ headers: request.headers });
        if (!session?.user?.id) return new Response("Unauthorized", { status: 401 });

        const apiKey = process.env.PAYMOB;
        if (!apiKey) return new Response("Payment not configured", { status: 500 });

        let plan: "monthly" | "lifetime";
        try {
          ({ plan } = (await request.json()) as { plan: "monthly" | "lifetime" });
        } catch { return new Response("Invalid body", { status: 400 }); }

        const planData = PLANS[plan];
        if (!planData) return new Response("Invalid plan", { status: 400 });

        const db = drizzle(env.DB);
        const now = new Date();

        try {
          // ── Step 1: Authenticate ────────────────────────────────────────────
          const authRes = await fetch(`${PAYMOB_BASE}/api/auth/tokens`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ api_key: apiKey }),
          });
          if (!authRes.ok) throw new Error(`Auth failed: ${authRes.status}`);
          const { token } = (await authRes.json()) as { token: string };

          // ── Step 2: Register Order ──────────────────────────────────────────
          const orderRes = await fetch(`${PAYMOB_BASE}/api/ecommerce/orders`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              auth_token: token,
              delivery_needed: false,
              amount_cents: planData.amountCents,
              currency: planData.currency,
              items: [{
                name: planData.name,
                amount_cents: planData.amountCents,
                description: planData.name,
                quantity: 1,
              }],
            }),
          });
          if (!orderRes.ok) throw new Error(`Order failed: ${orderRes.status}`);
          const { id: paymobOrderId } = (await orderRes.json()) as { id: number };

          // ── Step 3: Get Payment Key ─────────────────────────────────────────
          const userName = (session.user.name ?? "Pilgrim").split(" ");
          const keyRes = await fetch(`${PAYMOB_BASE}/api/acceptance/payment_keys`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              auth_token: token,
              amount_cents: planData.amountCents,
              expiration: 3600,
              order_id: paymobOrderId,
              currency: planData.currency,
              integration_id: INTEGRATION_ID,
              billing_data: {
                first_name: userName[0] ?? "Pilgrim",
                last_name: userName[1] ?? "User",
                email: session.user.email,
                phone_number: "N/A",
                apartment: "NA", floor: "NA", street: "NA",
                building: "NA", city: "Mecca", country: "SA",
                state: "NA", postal_code: "NA",
              },
            }),
          });
          if (!keyRes.ok) throw new Error(`Payment key failed: ${keyRes.status}`);
          const { token: paymentKey } = (await keyRes.json()) as { token: string };

          // ── Save pending subscription to DB ─────────────────────────────────
          const subId = crypto.randomUUID();
          await db.insert(subscription).values({
            id: subId,
            userId: session.user.id,
            plan,
            status: "pending",
            amountCents: planData.amountCents,
            paymobOrderId: String(paymobOrderId),
            createdAt: now,
            updatedAt: now,
          });

          const iframeUrl = `${PAYMOB_BASE}/api/acceptance/iframes/${IFRAME_ID}?payment_token=${paymentKey}`;

          return Response.json({ iframeUrl, subscriptionId: subId });
        } catch (e) {
          console.error("[Payment] Error:", e);
          return new Response("Payment initiation failed", { status: 502 });
        }
      },
    },
  },
});
