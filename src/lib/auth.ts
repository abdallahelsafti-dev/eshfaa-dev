/**
 * Better Auth server-side instance factory.
 * Called per-request from the auth API route; result is module-level cached
 * (safe in Cloudflare Workers where the isolate persists across requests).
 */
import { betterAuth, type BetterAuthOptions } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { drizzle } from "drizzle-orm/d1";
import * as schema from "@/db/schema";

// ── PBKDF2 password hasher (Web Crypto API — no CPU limit issues) ─────────────
// Better-auth's default scrypt (N=16384) exceeds Cloudflare Workers CPU budget.
// PBKDF2-SHA256 with 100k iterations takes ~1ms (I/O-bound) and is safe.
const _PBKDF2 = {
  async hash(password: string): Promise<string> {
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const saltHex = Array.from(salt).map(b => b.toString(16).padStart(2, "0")).join("");
    const key = await crypto.subtle.importKey(
      "raw", new TextEncoder().encode(password), { name: "PBKDF2" }, false, ["deriveBits"]
    );
    const bits = await crypto.subtle.deriveBits(
      { name: "PBKDF2", salt, iterations: 100000, hash: "SHA-256" }, key, 512
    );
    const hashHex = Array.from(new Uint8Array(bits)).map(b => b.toString(16).padStart(2, "0")).join("");
    return `pbkdf2:100000:${saltHex}:${hashHex}`;
  },
  async verify({ hash, password }: { hash: string; password: string }): Promise<boolean> {
    if (!hash.startsWith("pbkdf2:")) return false;
    const parts = hash.split(":");
    const iterations = parseInt(parts[1]);
    const saltHex = parts[2];
    const hashHex = parts[3];
    const salt = new Uint8Array((saltHex.match(/.{2}/g) ?? []).map(h => parseInt(h, 16)));
    const expected = new Uint8Array((hashHex.match(/.{2}/g) ?? []).map(h => parseInt(h, 16)));
    const key = await crypto.subtle.importKey(
      "raw", new TextEncoder().encode(password), { name: "PBKDF2" }, false, ["deriveBits"]
    );
    const bits = await crypto.subtle.deriveBits(
      { name: "PBKDF2", salt, iterations, hash: "SHA-256" }, key, 512
    );
    const derived = new Uint8Array(bits);
    if (derived.length !== expected.length) return false;
    let diff = 0;
    for (let i = 0; i < derived.length; i++) diff |= derived[i] ^ expected[i];
    return diff === 0;
  },
};

// Use BetterAuthOptions so the cache type is stable regardless of which
// social providers are configured at runtime.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let _auth: ReturnType<typeof betterAuth<any>> | undefined;

export function getAuth(db: D1Database) {
  if (_auth) return _auth;

  const googleClientId = process.env.GOOGLE_CLIENT_ID;
  const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET;

  // Origins allowed to make auth requests. Better-auth rejects anything else
  // with INVALID_ORIGIN. Defaults cover dev + prod; extend via env without
  // redeploying by setting BETTER_AUTH_EXTRA_ORIGINS="https://a.com,https://b.com".
  const extraOrigins = (process.env.BETTER_AUTH_EXTRA_ORIGINS ?? "")
    .split(",").map(s => s.trim()).filter(Boolean);

  const options: BetterAuthOptions = {
    trustedOrigins: [
      "http://localhost:1234",
      "http://localhost:3000",
      "http://localhost:8787",
      "https://hajj.eshfaa.org",
      "https://hajj.eshfaa.com",
      "https://eshfaa.org",
      "https://eshfaa.com",
      ...extraOrigins,
    ],
    database: drizzleAdapter(drizzle(db), {
      provider: "sqlite",
      schema: {
        user: schema.user,
        session: schema.session,
        account: schema.account,
        verification: schema.verification,
      },
    }),
    emailAndPassword: {
      enabled: true,
      password: _PBKDF2,
      sendResetPassword: async ({ user, url }: { user: { email: string; name?: string | null }; url: string }) => {
        const key = process.env.RESEND;
        if (!key) { console.error("[Reset] RESEND key missing"); return; }
        console.log("[Reset] Sending to:", user.email, "URL:", url);
        const res = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: { "Authorization": `Bearer ${key}`, "Content-Type": "application/json" },
          body: JSON.stringify({
            from: "Eshfaa <onboarding@resend.dev>",
            to: [user.email],
            subject: "إعادة تعيين كلمة مرور Eshfaa",
            html: `
              <div dir="rtl" style="font-family:sans-serif;max-width:560px;margin:0 auto;padding:32px 24px;background:#fff;border-radius:16px;">
                <h2 style="color:#1e3a8a;margin-bottom:8px;">إعادة تعيين كلمة المرور</h2>
                <p style="color:#374151;">مرحباً ${user.name ?? ""}،</p>
                <p style="color:#374151;">تلقّينا طلباً لإعادة تعيين كلمة مرور حسابك في <strong>إشفاء</strong>.</p>
                <a href="${url}" style="display:inline-block;background:#2563eb;color:#fff;padding:14px 28px;border-radius:50px;text-decoration:none;font-weight:600;margin:20px 0;">إعادة تعيين كلمة المرور</a>
                <p style="color:#6b7280;font-size:13px;">الرابط صالح لمدة ساعة. إذا لم تطلب ذلك يمكنك تجاهل هذا البريد.</p>
                <hr style="border:none;border-top:1px solid #e5e7eb;margin:24px 0;">
                <p style="color:#9ca3af;font-size:12px;">فريق إشفاء للرعاية الصحية · hajj.eshfaa.com</p>
              </div>`,
          }),
        });
        const resendData = await res.json().catch(() => ({}));
        if (!res.ok) {
          console.error("[Reset] Resend failed:", res.status, JSON.stringify(resendData));
        } else {
          console.log("[Reset] Email sent successfully:", JSON.stringify(resendData));
        }
      },
    },
    account: {
      accountLinking: {
        enabled: true,
        trustedProviders: ["google"],
        requireLocalEmailVerified: false,
      },
    },
  };

  if (googleClientId && googleClientSecret) {
    options.socialProviders = {
      google: { clientId: googleClientId, clientSecret: googleClientSecret },
    };
  }

  _auth = betterAuth(options);
  return _auth;
}
