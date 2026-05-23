/**
 * Per-tier usage caps for Eshfaa.
 * Single source of truth — referenced by /api/chat, /api/tts-live, /api/usage,
 * and the UI usage bars. Update here to change product behavior everywhere.
 *
 * Tiers:
 *   anon       — not logged in (cookie-tracked, lifetime cap)
 *   free       — registered but unpaid (lifetime cap)
 *   monthly    — 49 SAR / 30 days
 *   annual     — 299 SAR / year
 *   lifetime   — 499 SAR one-time, monthly fair-use cap
 *   topup      — virtual tier; topups add to whatever active tier is
 */

export type Tier = "anon" | "free" | "monthly" | "annual" | "lifetime";

export interface TierLimits {
  /** Tokens per UTC day (rolling). 0 = no daily limit. */
  dailyTokens: number;
  /** Tokens per calendar month. 0 = no monthly limit. */
  monthlyTokens: number;
  /** Voice seconds per UTC day. 0 = voice disabled. */
  dailyVoiceSeconds: number;
  /** Voice seconds per calendar month. 0 = no monthly limit. */
  monthlyVoiceSeconds: number;
  /** Voice allowed at all? */
  voiceEnabled: boolean;
  /** Display label for UI (English, gets translated client-side via i18n). */
  label: string;
}

export const TIER_LIMITS: Record<Tier, TierLimits> = {
  // Anon: cookie/IP-tracked. We treat both dailyTokens and monthlyTokens as
  // *lifetime* for an anonymous session (3 messages / ~5k tokens total).
  anon: {
    dailyTokens: 5_000,
    monthlyTokens: 5_000,
    dailyVoiceSeconds: 0,
    monthlyVoiceSeconds: 0,
    voiceEnabled: false,
    label: "Guest",
  },
  free: {
    dailyTokens: 10_000,
    monthlyTokens: 10_000,
    dailyVoiceSeconds: 0,
    monthlyVoiceSeconds: 0,
    voiceEnabled: false,
    label: "Free",
  },
  monthly: {
    dailyTokens: 50_000,
    monthlyTokens: 750_000,
    dailyVoiceSeconds: 180,        // 3 minutes
    monthlyVoiceSeconds: 2_700,    // 45 minutes
    voiceEnabled: true,
    label: "Monthly",
  },
  annual: {
    dailyTokens: 100_000,
    monthlyTokens: 1_500_000,
    dailyVoiceSeconds: 300,        // 5 minutes
    monthlyVoiceSeconds: 4_500,    // 75 minutes
    voiceEnabled: true,
    label: "Annual",
  },
  lifetime: {
    dailyTokens: 1_000_000,
    monthlyTokens: 5_000_000,
    dailyVoiceSeconds: 420,        // 7 minutes
    monthlyVoiceSeconds: 3_600,    // 60 minutes
    voiceEnabled: true,
    label: "Lifetime",
  },
};

/** Topup bundles — additive grants applied to the current month on successful
 *  payment. Three sizes with a built-in volume discount that keeps the monthly
 *  subscription (49 SAR / 750k tokens) clearly the better long-term deal.
 *
 *  The `plan` key is stored in the `subscription.plan` column so the callback
 *  can map a paid order back to its bundle without touching schema.
 */
export type TopupBundleId = "topup_single" | "topup_triple" | "topup_mega";

export interface TopupBundle {
  id: TopupBundleId;
  label: string;
  tokens: number;
  voiceSeconds: number;
  /** Price in SAR halalas (1 SAR = 100 halalas) — what Paymob is charged. */
  priceCents: number;
  /** Price in SAR for display. */
  priceSar: number;
  /** Compared-to-single discount in SAR (0 for the single bundle itself). */
  savingsSar: number;
}

export const TOPUP_BUNDLES: Record<TopupBundleId, TopupBundle> = {
  topup_single: {
    id: "topup_single",
    label: "Single",
    tokens: 20_000,
    voiceSeconds: 300,        // 5 min
    priceCents: 2_000,
    priceSar: 20,
    savingsSar: 0,
  },
  topup_triple: {
    id: "topup_triple",
    label: "Triple",
    tokens: 60_000,
    voiceSeconds: 900,        // 15 min
    priceCents: 5_000,
    priceSar: 50,
    savingsSar: 10,           // single×3 = 60 SAR, this is 50 SAR
  },
  topup_mega: {
    id: "topup_mega",
    label: "Mega",
    tokens: 120_000,
    voiceSeconds: 1_800,      // 30 min
    priceCents: 9_000,
    priceSar: 90,
    savingsSar: 30,           // single×6 = 120 SAR, this is 90 SAR
  },
};
