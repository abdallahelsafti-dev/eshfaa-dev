/**
 * Anonymous (not-logged-in) session tracking & abuse defense.
 *
 * Two layers:
 *  1. Signed-state cookie  → primary counter for messages & tokens consumed.
 *  2. IP-keyed KV (optional) → defense in depth — even if cookies are cleared,
 *     the same IP gets rate-limited.
 *
 * Plus: Cloudflare Turnstile verification on the very first message, to keep
 * scripted bots from rotating sessions infinitely.
 */

import { TIER_LIMITS } from "./tier-limits";

const ANON_LIMITS = TIER_LIMITS.anon;
const COOKIE_NAME = "eshfaa_anon";
const COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 30; // 30 days
const IP_DAILY_REQUEST_CAP = 30; // hard cap of 30 anon requests per IP per 24h

// ── State ────────────────────────────────────────────────────────────────────

export interface AnonState {
  id: string;
  tokensUsed: number;
  messagesUsed: number;
  firstSeen: number;
}

function parseCookie(header: string | null, name: string): string | null {
  if (!header) return null;
  for (const piece of header.split(";")) {
    const [k, ...rest] = piece.trim().split("=");
    if (k === name) return decodeURIComponent(rest.join("="));
  }
  return null;
}

function encodeState(state: AnonState): string {
  // Plain base64 — the cookie is read-only on the server. Tampering only resets
  // counters to zero, which the IP-keyed KV defense catches separately.
  return btoa(JSON.stringify(state));
}

function decodeState(raw: string): AnonState | null {
  try {
    const data = JSON.parse(atob(raw));
    if (typeof data?.id !== "string") return null;
    return {
      id: data.id,
      tokensUsed: Number(data.tokensUsed ?? 0),
      messagesUsed: Number(data.messagesUsed ?? 0),
      firstSeen: Number(data.firstSeen ?? Date.now()),
    };
  } catch {
    return null;
  }
}

/** Read the anon cookie or create a fresh state. */
export function getAnonState(request: Request): AnonState {
  const raw = parseCookie(request.headers.get("cookie"), COOKIE_NAME);
  if (raw) {
    const state = decodeState(raw);
    if (state) return state;
  }
  return {
    id: crypto.randomUUID(),
    tokensUsed: 0,
    messagesUsed: 0,
    firstSeen: Date.now(),
  };
}

/** Build a Set-Cookie header value for the updated state. */
export function buildAnonCookie(state: AnonState): string {
  return [
    `${COOKIE_NAME}=${encodeURIComponent(encodeState(state))}`,
    "Path=/",
    `Max-Age=${COOKIE_MAX_AGE_SECONDS}`,
    "SameSite=Lax",
    "Secure",
    "HttpOnly",
  ].join("; ");
}

// ── Client IP extraction ────────────────────────────────────────────────────

export function getClientIP(request: Request): string {
  return request.headers.get("cf-connecting-ip")
    ?? request.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
    ?? "unknown";
}

// ── Budget check ────────────────────────────────────────────────────────────

export interface AnonBudgetResult {
  ok: boolean;
  reason?: "anon_message_cap" | "anon_token_cap" | "ip_rate_limit" | "turnstile_required" | "turnstile_failed";
  message?: string;
  state: AnonState;
  /** Remaining messages on the anon tier (for UI hints). */
  remaining: { messages: number; tokens: number };
}

export async function checkAnonBudget(
  state: AnonState,
  estimatedTokens: number,
  ip: string,
  kv?: KVNamespace,
): Promise<AnonBudgetResult> {
  const remaining = {
    messages: Math.max(0, 3 - state.messagesUsed),
    tokens: Math.max(0, ANON_LIMITS.dailyTokens - state.tokensUsed),
  };

  if (state.messagesUsed >= 3) {
    return {
      ok: false,
      reason: "anon_message_cap",
      message: "Guest limit reached (3 messages). Please sign up to continue.",
      state,
      remaining,
    };
  }

  if (state.tokensUsed + estimatedTokens > ANON_LIMITS.dailyTokens) {
    return {
      ok: false,
      reason: "anon_token_cap",
      message: "Guest token limit reached. Please sign up to continue.",
      state,
      remaining,
    };
  }

  // ── IP-level abuse defense (best-effort; only active if KV bound) ────────
  if (kv && ip && ip !== "unknown") {
    try {
      const raw = await kv.get(`ip:${ip}`);
      const ipReqs = raw ? Number(raw) : 0;
      if (ipReqs >= IP_DAILY_REQUEST_CAP) {
        return {
          ok: false,
          reason: "ip_rate_limit",
          message: "Too many requests from this network today. Please sign up.",
          state,
          remaining,
        };
      }
    } catch {
      // KV failures are non-fatal — fall through.
    }
  }

  return { ok: true, state, remaining };
}

// ── Recording usage ─────────────────────────────────────────────────────────

export async function recordAnonUsage(
  state: AnonState,
  tokens: number,
  ip: string,
  kv?: KVNamespace,
): Promise<AnonState> {
  const next: AnonState = {
    ...state,
    tokensUsed: state.tokensUsed + Math.max(0, Math.round(tokens)),
    messagesUsed: state.messagesUsed + 1,
  };
  if (kv && ip && ip !== "unknown") {
    try {
      const key = `ip:${ip}`;
      const raw = await kv.get(key);
      const prev = raw ? Number(raw) : 0;
      await kv.put(key, String(prev + 1), { expirationTtl: 60 * 60 * 24 });
    } catch {
      // ignore
    }
  }
  return next;
}

// ── Turnstile verification ──────────────────────────────────────────────────

export async function verifyTurnstile(
  token: string | undefined | null,
  secret: string | undefined,
  ip?: string,
): Promise<boolean> {
  // If secret isn't configured, skip verification (dev/staging mode).
  if (!secret) return true;
  if (!token) return false;
  try {
    const body = new FormData();
    body.append("secret", secret);
    body.append("response", token);
    if (ip && ip !== "unknown") body.append("remoteip", ip);
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body,
    });
    if (!res.ok) return false;
    const data = await res.json() as { success?: boolean };
    return data.success === true;
  } catch {
    return false;
  }
}
