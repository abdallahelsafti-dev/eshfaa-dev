import "@tanstack/react-start";
import { createFileRoute } from "@tanstack/react-router";
import { getCfEnv } from "@/lib/cf-env";
import { getAuth } from "@/lib/auth";
import { drizzle } from "drizzle-orm/d1";
import { subscription } from "@/db/schema";
import { TOPUP_BUNDLES, type TopupBundleId } from "@/lib/tier-limits";
import { validatePromoCode, applyDiscount } from "@/lib/promo";
import { isProfileComplete } from "@/lib/usage";

const PAYMOB_BASE = "https://ksa.paymob.com";
const INTEGRATION_ID = 17259;
const IFRAME_ID = 10394;

type SubscriptionPlanId = "monthly" | "annual" | "lifetime" | TopupBundleId;

const PLANS: Record<SubscriptionPlanId, { name: string; amountCents: number; currency: string }> = {
  monthly:       { name: "Premium Medical — Monthly", amountCents: 4900,  currency: "SAR" },
  annual:        { name: "Premium Medical — Annual",   amountCents: 29900, currency: "SAR" },
  lifetime:      { name: "Lifetime Chatbot Access",    amountCents: 49900, currency: "SAR" },
  // Topup bundles — amounts must mirror TOPUP_BUNDLES so callback can trust either source.
  topup_single:  { name: "Top-up — 20k messages + 5 min voice",   amountCents: TOPUP_BUNDLES.topup_single.priceCents,  currency: "SAR" },
  topup_triple:  { name: "Top-up Triple — 60k messages + 15 min", amountCents: TOPUP_BUNDLES.topup_triple.priceCents,  currency: "SAR" },
  topup_mega:    { name: "Top-up Mega — 120k messages + 30 min",  amountCents: TOPUP_BUNDLES.topup_mega.priceCents,    currency: "SAR" },
};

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

        let plan: SubscriptionPlanId;
        let promoCodeInput: string | undefined;
        try {
          const parsed = (await request.json()) as { plan: SubscriptionPlanId; promoCode?: string };
          plan = parsed.plan;
          promoCodeInput = parsed.promoCode;
        } catch { return new Response("Invalid body", { status: 400 }); }

        const planData = PLANS[plan];
        if (!planData) return new Response("Invalid plan", { status: 400 });

        const db = drizzle(env.DB);
        const now = new Date();

        // ── Profile completeness gate (verification fields required) ────────
        const profileOk = await isProfileComplete(db, session.user.id);
        if (!profileOk) {
          return new Response(
            JSON.stringify({
              error: "profile_incomplete",
              message: "أكمل بياناتك (رقم الهوية، شركة التأمين، رقم البوليصة) قبل الاشتراك",
            }),
            { status: 403, headers: { "Content-Type": "application/json" } },
          );
        }

        // ── Promo code: validate + compute discounted amount ────────────────
        let discountedAmount = planData.amountCents;
        let appliedPromoCodeId: string | null = null;
        if (promoCodeInput) {
          const promoResult = await validatePromoCode(db, session.user.id, promoCodeInput, plan);
          if (!promoResult.valid || !promoResult.promoCode) {
            return new Response(
              JSON.stringify({
                error: "promo_invalid",
                reason: promoResult.reason,
                message: promoResult.message ?? "رمز الخصم غير صالح",
              }),
              { status: 400, headers: { "Content-Type": "application/json" } },
            );
          }
          discountedAmount = applyDiscount(planData.amountCents, promoResult.promoCode.discountPercent);
          appliedPromoCodeId = promoResult.promoCode.id;
        }

        try {
          // ── Special case: 100% discount → skip Paymob, mark paid directly ──
          if (discountedAmount === 0 && appliedPromoCodeId) {
            const { recordRedemption } = await import("@/lib/promo");
            const subId = crypto.randomUUID();
            const expiresAt =
              plan === "monthly" ? new Date(now.getTime() + 30  * 24 * 60 * 60 * 1000) :
              plan === "annual"  ? new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000) :
                                   null;
            await db.insert(subscription).values({
              id: subId,
              userId: session.user.id,
              plan,
              status: "paid",
              amountCents: 0,
              paymobOrderId: null,
              promoCodeId: appliedPromoCodeId,
              expiresAt: expiresAt ?? undefined,
              createdAt: now,
              updatedAt: now,
            });
            // Find discount % from the validated code
            const promoResult = await validatePromoCode(db, session.user.id, promoCodeInput!, plan);
            const discountPct = promoResult.promoCode?.discountPercent ?? 100;
            await recordRedemption(db, session.user.id, appliedPromoCodeId, subId, discountPct);
            // Mimic the same response shape so the client redirects to success
            return Response.json({ iframeUrl: "/payment-success?free=1", subscriptionId: subId });
          }

          // ── Step 1: Authenticate ────────────────────────────────────────────
          const authRes = await fetch(`${PAYMOB_BASE}/api/auth/tokens`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ api_key: apiKey }),
          });
          if (!authRes.ok) throw new Error(`Auth failed: ${authRes.status}`);
          const { token } = (await authRes.json()) as { token: string };

          // ── Step 2: Register Order (use DISCOUNTED amount) ──────────────────
          const orderRes = await fetch(`${PAYMOB_BASE}/api/ecommerce/orders`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              auth_token: token,
              delivery_needed: false,
              amount_cents: discountedAmount,
              currency: planData.currency,
              items: [{
                name: planData.name,
                amount_cents: discountedAmount,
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
              amount_cents: discountedAmount,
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

          // ── Save pending subscription to DB (with discounted amount + promo) ──
          const subId = crypto.randomUUID();
          await db.insert(subscription).values({
            id: subId,
            userId: session.user.id,
            plan,
            status: "pending",
            amountCents: discountedAmount,
            paymobOrderId: String(paymobOrderId),
            promoCodeId: appliedPromoCodeId,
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
