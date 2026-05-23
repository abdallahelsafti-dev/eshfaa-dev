/**
 * Per-user usage tracking & budget enforcement.
 * Backed by the `usage_counters` table (one row per user per period).
 *
 * Usage from server route handlers:
 *   const { db, userId, tier } = await loadUserContext(env, request);
 *   const check = await assertWithinBudget(db, userId, tier, { tokens: 0, voiceSeconds: 0 });
 *   if (!check.ok) return new Response(check.reason, { status: 429 });
 *   ...do the work, then:
 *   await recordUsage(db, userId, { tokens: actualTokens, voiceSeconds: actualSecs });
 */

import { drizzle } from "drizzle-orm/d1";
import { eq, and, desc } from "drizzle-orm";
import { usageCounter, subscription, userProfile } from "@/db/schema";
import { TIER_LIMITS, type Tier, type TierLimits } from "./tier-limits";

type Db = ReturnType<typeof drizzle>;

// ── Period helpers ───────────────────────────────────────────────────────────

/** YYYYMM for the current UTC month. */
export function getCurrentPeriod(now: Date = new Date()): string {
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, "0");
  return `${y}${m}`;
}

/** YYYYMMDD for the current UTC day. */
export function getCurrentDayKey(now: Date = new Date()): string {
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, "0");
  const d = String(now.getUTCDate()).padStart(2, "0");
  return `${y}${m}${d}`;
}

// ── Profile completeness gate ────────────────────────────────────────────────

/**
 * Returns true if the user has filled the three verification fields required
 * before they can use AI features or redeem a promo code.
 * Cheap query — just a single row select with three column checks.
 */
export async function isProfileComplete(db: Db, userId: string): Promise<boolean> {
  const row = await db
    .select({
      nationalId: userProfile.nationalId,
      insuranceCompany: userProfile.insuranceCompany,
      insurancePolicyNumber: userProfile.insurancePolicyNumber,
    })
    .from(userProfile)
    .where(eq(userProfile.userId, userId))
    .get();
  if (!row) return false;
  return Boolean(row.nationalId && row.insuranceCompany && row.insurancePolicyNumber);
}

// ── Tier resolution ──────────────────────────────────────────────────────────

/**
 * Determine the user's current paid tier by looking up their most recent
 * successful subscription. Falls back to "free" if none.
 */
export async function getUserTier(db: Db, userId: string): Promise<Tier> {
  const now = new Date();
  const rows = await db
    .select()
    .from(subscription)
    .where(and(
      eq(subscription.userId, userId),
      eq(subscription.status, "paid"),
    ))
    .orderBy(desc(subscription.createdAt))
    .all();

  // Lifetime first (never expires)
  if (rows.some(r => r.plan === "lifetime")) return "lifetime";

  // Annual — not expired
  const annual = rows.find(r => r.plan === "annual" && (!r.expiresAt || r.expiresAt > now));
  if (annual) return "annual";

  // Monthly — not expired
  const monthly = rows.find(r => r.plan === "monthly" && (!r.expiresAt || r.expiresAt > now));
  if (monthly) return "monthly";

  return "free";
}

// ── Counter row management ───────────────────────────────────────────────────

/**
 * Get or create the counter row for the current period.
 * Resets today's counters when dayKey rolls over.
 */
async function getOrCreateCounter(db: Db, userId: string, now: Date) {
  const period = getCurrentPeriod(now);
  const dayKey = getCurrentDayKey(now);

  const existing = await db
    .select()
    .from(usageCounter)
    .where(and(eq(usageCounter.userId, userId), eq(usageCounter.period, period)))
    .get();

  if (existing) {
    // Day rollover → reset today's counters
    if (existing.dayKey !== dayKey) {
      await db.update(usageCounter)
        .set({ dayKey, tokenCountToday: 0, voiceSecondsToday: 0, updatedAt: now })
        .where(eq(usageCounter.id, existing.id));
      return { ...existing, dayKey, tokenCountToday: 0, voiceSecondsToday: 0 };
    }
    return existing;
  }

  const row = {
    id: crypto.randomUUID(),
    userId,
    period,
    dayKey,
    tokenCount: 0,
    tokenCountToday: 0,
    voiceSeconds: 0,
    voiceSecondsToday: 0,
    topupTokens: 0,
    topupVoiceSeconds: 0,
    createdAt: now,
    updatedAt: now,
  };
  await db.insert(usageCounter).values(row);
  return row;
}

// ── Budget check ─────────────────────────────────────────────────────────────

export interface BudgetRequest {
  /** Estimated tokens this call will consume. Pre-flight estimate. */
  tokens?: number;
  /** Estimated voice seconds this call will consume. */
  voiceSeconds?: number;
}

export interface BudgetResult {
  ok: boolean;
  /** Machine-readable reason code for the UI. */
  reason?:
    | "voice_disabled"
    | "daily_token_cap"
    | "monthly_token_cap"
    | "daily_voice_cap"
    | "monthly_voice_cap";
  /** Human-readable message (English; UI can translate by reason code). */
  message?: string;
  /** Current usage state, returned for UI display. */
  usage?: UsageSummary;
}

/**
 * Pre-flight check: would the requested usage exceed any cap?
 * Pass tokens=0 for a query without estimate (we still verify already-over-cap).
 */
export async function assertWithinBudget(
  db: Db,
  userId: string,
  tier: Tier,
  req: BudgetRequest,
): Promise<BudgetResult> {
  const limits = TIER_LIMITS[tier];
  const now = new Date();
  const counter = await getOrCreateCounter(db, userId, now);

  const wantTokens = req.tokens ?? 0;
  const wantVoice = req.voiceSeconds ?? 0;

  // Voice gate (free / anon tiers)
  if (wantVoice > 0 && !limits.voiceEnabled) {
    return {
      ok: false,
      reason: "voice_disabled",
      message: "Voice chat requires a paid subscription.",
      usage: summarize(counter, limits),
    };
  }

  // Effective caps include topup grants for current period
  const monthlyTokenCap = limits.monthlyTokens + (counter.topupTokens ?? 0);
  const monthlyVoiceCap = limits.monthlyVoiceSeconds + (counter.topupVoiceSeconds ?? 0);

  // Daily token cap
  if (limits.dailyTokens > 0 && counter.tokenCountToday + wantTokens > limits.dailyTokens) {
    return {
      ok: false,
      reason: "daily_token_cap",
      message: `Daily limit of ${limits.dailyTokens.toLocaleString()} tokens reached.`,
      usage: summarize(counter, limits),
    };
  }

  // Monthly token cap
  if (monthlyTokenCap > 0 && counter.tokenCount + wantTokens > monthlyTokenCap) {
    return {
      ok: false,
      reason: "monthly_token_cap",
      message: `Monthly limit of ${monthlyTokenCap.toLocaleString()} tokens reached.`,
      usage: summarize(counter, limits),
    };
  }

  // Daily voice cap
  if (wantVoice > 0 && limits.dailyVoiceSeconds > 0
      && counter.voiceSecondsToday + wantVoice > limits.dailyVoiceSeconds) {
    return {
      ok: false,
      reason: "daily_voice_cap",
      message: `Daily voice limit of ${Math.floor(limits.dailyVoiceSeconds / 60)} minutes reached.`,
      usage: summarize(counter, limits),
    };
  }

  // Monthly voice cap
  if (wantVoice > 0 && monthlyVoiceCap > 0
      && counter.voiceSeconds + wantVoice > monthlyVoiceCap) {
    return {
      ok: false,
      reason: "monthly_voice_cap",
      message: `Monthly voice limit of ${Math.floor(monthlyVoiceCap / 60)} minutes reached.`,
      usage: summarize(counter, limits),
    };
  }

  return { ok: true, usage: summarize(counter, limits) };
}

// ── Record actual usage (called after the model call completes) ──────────────

export async function recordUsage(
  db: Db,
  userId: string,
  used: { tokens?: number; voiceSeconds?: number },
): Promise<void> {
  const now = new Date();
  const counter = await getOrCreateCounter(db, userId, now);

  const addTokens = Math.max(0, Math.round(used.tokens ?? 0));
  const addVoice = Math.max(0, Math.round(used.voiceSeconds ?? 0));
  if (!addTokens && !addVoice) return;

  await db.update(usageCounter)
    .set({
      tokenCount: counter.tokenCount + addTokens,
      tokenCountToday: counter.tokenCountToday + addTokens,
      voiceSeconds: counter.voiceSeconds + addVoice,
      voiceSecondsToday: counter.voiceSecondsToday + addVoice,
      updatedAt: now,
    })
    .where(eq(usageCounter.id, counter.id));
}

/**
 * Add a topup grant to the current period.
 * Called by /api/payment-callback on successful topup payment.
 */
export async function applyTopup(
  db: Db,
  userId: string,
  grant: { tokens: number; voiceSeconds: number },
): Promise<void> {
  const now = new Date();
  const counter = await getOrCreateCounter(db, userId, now);
  await db.update(usageCounter)
    .set({
      topupTokens: counter.topupTokens + grant.tokens,
      topupVoiceSeconds: counter.topupVoiceSeconds + grant.voiceSeconds,
      updatedAt: now,
    })
    .where(eq(usageCounter.id, counter.id));
}

// ── UI summary ───────────────────────────────────────────────────────────────

export interface UsageSummary {
  period: string;
  dayKey: string;
  tokens: { dailyUsed: number; dailyCap: number; monthlyUsed: number; monthlyCap: number };
  voice:  { dailyUsed: number; dailyCap: number; monthlyUsed: number; monthlyCap: number };
  topup:  { tokens: number; voiceSeconds: number };
}

function summarize(counter: {
  period: string; dayKey: string;
  tokenCount: number; tokenCountToday: number;
  voiceSeconds: number; voiceSecondsToday: number;
  topupTokens: number; topupVoiceSeconds: number;
}, limits: TierLimits): UsageSummary {
  return {
    period: counter.period,
    dayKey: counter.dayKey,
    tokens: {
      dailyUsed: counter.tokenCountToday,
      dailyCap: limits.dailyTokens,
      monthlyUsed: counter.tokenCount,
      monthlyCap: limits.monthlyTokens + counter.topupTokens,
    },
    voice: {
      dailyUsed: counter.voiceSecondsToday,
      dailyCap: limits.dailyVoiceSeconds,
      monthlyUsed: counter.voiceSeconds,
      monthlyCap: limits.monthlyVoiceSeconds + counter.topupVoiceSeconds,
    },
    topup: {
      tokens: counter.topupTokens,
      voiceSeconds: counter.topupVoiceSeconds,
    },
  };
}

/** Fetch usage summary without doing a budget check. Used by /api/usage. */
export async function getUsageSummary(db: Db, userId: string, tier: Tier): Promise<UsageSummary> {
  const counter = await getOrCreateCounter(db, userId, new Date());
  return summarize(counter, TIER_LIMITS[tier]);
}

// ── Topup history ───────────────────────────────────────────────────────────

export interface TopupHistoryEntry {
  id: string;
  plan: string;             // "topup_single" | "topup_triple" | "topup_mega"
  amountCents: number;
  status: string;           // "pending" | "paid" | "failed"
  createdAt: number;        // ms epoch
}

/** Recent topup purchases for the user, newest first. Used on /profile. */
export async function getTopupHistory(db: Db, userId: string, limit = 10): Promise<TopupHistoryEntry[]> {
  const rows = await db
    .select({
      id: subscription.id,
      plan: subscription.plan,
      amountCents: subscription.amountCents,
      status: subscription.status,
      createdAt: subscription.createdAt,
    })
    .from(subscription)
    .where(and(
      eq(subscription.userId, userId),
      // SQLite doesn't support LIKE in drizzle's `eq` directly; filter in JS.
    ))
    .orderBy(desc(subscription.createdAt))
    .all();

  return rows
    .filter(r => r.plan.startsWith("topup_"))
    .slice(0, limit)
    .map(r => ({
      id: r.id,
      plan: r.plan,
      amountCents: r.amountCents,
      status: r.status,
      createdAt: r.createdAt instanceof Date ? r.createdAt.getTime() : Number(r.createdAt),
    }));
}

// ── Token estimation (pre-flight) ────────────────────────────────────────────

/**
 * Rough token estimate from text. Used for pre-flight budget checks before we
 * have the actual Gemini usage report. ~4 chars per token is the industry rule
 * of thumb; we add a fixed buffer for the system prompt + context overhead.
 */
export function estimateTokens(text: string, systemOverhead = 4000): number {
  const userTokens = Math.ceil(text.length / 4);
  // Reserve ~700 output tokens as the max likely response
  return systemOverhead + userTokens + 700;
}

/** Estimate voice seconds from spoken text (rough: ~14 chars/sec at 150 wpm). */
export function estimateVoiceSeconds(text: string): number {
  return Math.max(1, Math.ceil(text.length / 14));
}
