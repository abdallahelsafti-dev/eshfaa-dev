import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { toast } from "sonner";
import logo from "@/assets/eshfaa.png";
import { useT } from "@/i18n";

export const Route = createFileRoute("/reset-password")({
  head: () => ({ meta: [{ title: "Reset Password · Eshfaa" }] }),
  validateSearch: (search: Record<string, unknown>) => ({
    token: (search.token as string) ?? "",
  }),
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const { token } = Route.useSearch();
  const navigate = useNavigate();
  const { dir } = useT();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (password.length < 8) { toast.error("Password must be at least 8 characters."); return; }
    if (password !== confirm) { toast.error("Passwords do not match."); return; }
    if (!token) { toast.error("Invalid or missing reset token."); return; }

    setLoading(true);
    const result = await authClient.resetPassword({ newPassword: password, token });
    setLoading(false);

    if (result.error) {
      toast.error(result.error.message ?? "Failed to reset password. The link may have expired.");
    } else {
      setDone(true);
      setTimeout(() => navigate({ to: "/login" }), 3000);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-muted/30 to-background px-4 py-12" dir={dir}>
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <img src={logo} alt="Eshfaa" className="size-20 mx-auto mb-4 rounded-2xl shadow-sm" />
          <h1 className="text-2xl font-bold tracking-tight">كلمة مرور جديدة</h1>
          <p className="text-sm text-muted-foreground mt-1">أدخل كلمة المرور الجديدة لحسابك</p>
        </div>

        <div className="bg-card rounded-3xl border border-border/60 p-8 shadow-sm">
          {done ? (
            <div className="text-center py-4">
              <div className="text-4xl mb-4">✅</div>
              <h2 className="text-lg font-semibold mb-2">تم إعادة تعيين كلمة المرور</h2>
              <p className="text-sm text-muted-foreground">جارٍ تحويلك إلى صفحة تسجيل الدخول…</p>
            </div>
          ) : !token ? (
            <div className="text-center py-4">
              <div className="text-4xl mb-4">❌</div>
              <p className="text-sm text-muted-foreground mb-4">رابط غير صالح أو منتهي الصلاحية.</p>
              <Link to="/forgot-password" className="text-primary text-sm font-medium hover:underline">
                طلب رابط جديد
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-sm font-medium">كلمة المرور الجديدة</label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-border/70 bg-background px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                  placeholder="••••••••"
                  dir="ltr"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium">تأكيد كلمة المرور</label>
                <input
                  type="password"
                  required
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  className="w-full rounded-xl border border-border/70 bg-background px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                  placeholder="••••••••"
                  dir="ltr"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-full bg-primary text-primary-foreground py-3 text-sm font-semibold hover:bg-primary/90 disabled:opacity-50 transition-colors"
              >
                {loading ? "جارٍ الحفظ…" : "حفظ كلمة المرور الجديدة"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
