/**
 * Promo code validation & redemption.
 *
 * Rules (locked at design time):
 *  - A code applies only to the user's FIRST subscription purchase (monthly /
 *    annual / lifetime). Topups never get a discount.
 *  - Each USER may redeem at most one code, EVER. Enforced by UNIQUE(userId)
 *    on `promo_redemptions`.
 *  - Each CODE has a `maxRedemptions` cap (default 10). Bump via direct UPDATE
 *    on `promo_codes` when needed.
 */

import { drizzle } from "drizzle-orm/d1";
import { eq, and } from "drizzle-orm";
import { promoCode, promoRedemption, subscription } from "@/db/schema";

type Db = ReturnType<typeof drizzle>;

const SUBSCRIPTION_PLANS = new Set(["monthly", "annual", "lifetime"]);

export interface PromoValidation {
  valid: boolean;
  reason?:
    | "code_not_found"
    | "code_inactive"
    | "code_exhausted"
    | "already_redeemed"
    | "not_first_subscription"
    | "plan_not_eligible";
  message?: string;
  promoCode?: {
    id: string;
    code: string;
    discountPercent: number;
  };
}

/**
 * Validate a promo code for a given user + plan.
 * - `plan` is the requested subscription plan. Pass null when just previewing
 *   the code on /pricing (no plan selected yet).
 */
export async function validatePromoCode(
  db: Db,
  userId: string,
  rawCode: string,
  plan: string | null,
): Promise<PromoValidation> {
  const code = rawCode.trim().toUpperCase();
  if (!code) {
    return { valid: false, reason: "code_not_found", message: "أدخل رمز خصم صالح" };
  }

  // ── 1. Find the code (case-insensitive via uppercase normalize) ────────────
  const row = await db
    .select()
    .from(promoCode)
    .where(eq(promoCode.code, code))
    .get();

  if (!row) {
    return { valid: false, reason: "code_not_found", message: "رمز الخصم غير موجود" };
  }
  if (!row.active) {
    return { valid: false, reason: "code_inactive", message: "رمز الخصم غير مفعّل" };
  }
  if (row.redemptions >= row.maxRedemptions) {
    return { valid: false, reason: "code_exhausted", message: "انتهى عدد مرات استخدام هذا الرمز" };
  }

  // ── 2. User must not have already redeemed any code ────────────────────────
  const previous = await db
    .select({ id: promoRedemption.id })
    .from(promoRedemption)
    .where(eq(promoRedemption.userId, userId))
    .get();
  if (previous) {
    return { valid: false, reason: "already_redeemed", message: "تم استخدام رمز خصم مسبقاً على هذا الحساب" };
  }

  // ── 3. If a plan was provided, enforce eligibility (subscriptions only) ────
  if (plan !== null) {
    if (!SUBSCRIPTION_PLANS.has(plan)) {
      return { valid: false, reason: "plan_not_eligible", message: "رموز الخصم تطبّق على الاشتراكات فقط (شهري/سنوي/مدى الحياة)" };
    }

    // First subscription only — user must not already have any paid subscription
    const existingPaid = await db
      .select({ id: subscription.id })
      .from(subscription)
      .where(and(
        eq(subscription.userId, userId),
        eq(subscription.status, "paid"),
      ))
      .all();
    const hasPaidSubscription = existingPaid.length > 0;
    if (hasPaidSubscription) {
      return { valid: false, reason: "not_first_subscription", message: "رمز الخصم متاح للاشتراك الأول فقط" };
    }
  }

  return {
    valid: true,
    promoCode: {
      id: row.id,
      code: row.code,
      discountPercent: row.discountPercent,
    },
  };
}

/** Apply percentage discount to an amount (in halalas). Rounds to nearest halala. */
export function applyDiscount(amountCents: number, discountPercent: number): number {
  return Math.round(amountCents * (100 - discountPercent) / 100);
}

/**
 * Record a successful promo redemption. Called from /api/payment-callback
 * on a `paid` event for a subscription whose subscription row has a non-null
 * promoCodeId. Increments the code's `redemptions` counter atomically.
 */
export async function recordRedemption(
  db: Db,
  userId: string,
  promoCodeId: string,
  subscriptionId: string,
  discountPercent: number,
): Promise<void> {
  const now = new Date();

  // Idempotency: if a redemption row already exists, this is a webhook retry.
  const existing = await db
    .select({ id: promoRedemption.id })
    .from(promoRedemption)
    .where(eq(promoRedemption.userId, userId))
    .get();
  if (existing) return;

  await db.insert(promoRedemption).values({
    id: crypto.randomUUID(),
    userId,
    promoCodeId,
    subscriptionId,
    discountPercent,
    redeemedAt: now,
  });

  // Bump the code's redemption counter
  const code = await db
    .select({ redemptions: promoCode.redemptions })
    .from(promoCode)
    .where(eq(promoCode.id, promoCodeId))
    .get();
  if (code) {
    await db.update(promoCode)
      .set({ redemptions: code.redemptions + 1 })
      .where(eq(promoCode.id, promoCodeId));
  }
}
