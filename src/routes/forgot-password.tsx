import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { toast } from "sonner";
import logo from "@/assets/eshfaa.png";
import { useT } from "@/i18n";

export const Route = createFileRoute("/forgot-password")({
  head: () => ({ meta: [{ title: "Forgot Password · Eshfaa" }] }),
  component: ForgotPasswordPage,
});

function ForgotPasswordPage() {
  const { dir } = useT();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      await authClient.forgetPassword({ email, redirectTo: "/reset-password" });
    } catch { /* non-critical — always show success */ }
    setLoading(false);
    // Always show success for security (prevents email enumeration)
    setSent(true);
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-muted/30 to-background px-4 py-12" dir={dir}>
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <img src={logo} alt="Eshfaa" className="size-20 mx-auto mb-4 rounded-2xl shadow-sm" />
          <h1 className="text-2xl font-bold tracking-tight">نسيت كلمة المرور؟</h1>
          <p className="text-sm text-muted-foreground mt-1">أدخل بريدك الإلكتروني وسنرسل لك رابط إعادة التعيين</p>
        </div>

        <div className="bg-card rounded-3xl border border-border/60 p-8 shadow-sm">
          {sent ? (
            <div className="text-center py-4">
              <div className="text-4xl mb-4">📧</div>
              <h2 className="text-lg font-semibold mb-2">تحقق من بريدك الإلكتروني</h2>
              <p className="text-sm text-muted-foreground mb-3">
                إذا كان <strong>{email}</strong> مرتبطاً بحساب إشفاء، ستصلك رسالة بها رابط إعادة التعيين.
              </p>
              <div className="rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200/60 px-4 py-3 text-xs text-amber-700 dark:text-amber-400 text-start mb-5">
                <strong>هل سجّلت بحساب Google؟</strong> استخدم زر "تسجيل الدخول بـ Google" مباشرةً — لا تحتاج إلى كلمة مرور.
              </div>
              <Link to="/login" className="text-primary text-sm font-medium hover:underline">
                العودة إلى تسجيل الدخول
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="email" className="text-sm font-medium">البريد الإلكتروني</label>
                <input
                  id="email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-border/70 bg-background px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                  placeholder="you@example.com"
                  dir="ltr"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-full bg-primary text-primary-foreground py-3 text-sm font-semibold hover:bg-primary/90 disabled:opacity-50 transition-colors mt-2"
              >
                {loading ? "جارٍ الإرسال…" : "إرسال رابط إعادة التعيين"}
              </button>
              <p className="text-center text-xs text-muted-foreground mt-4">
                تذكرت كلمة المرور؟{" "}
                <Link to="/login" className="text-primary font-medium hover:underline">
                  تسجيل الدخول
                </Link>
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
