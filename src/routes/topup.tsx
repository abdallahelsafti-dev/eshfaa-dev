import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useSession } from "@/lib/auth-client";
import { useT } from "@/i18n";
import { Plus, Sparkles, MessageCircleQuestion, Crown } from "lucide-react";
import UsageBar from "@/components/UsageBar";
import { TOPUP_BUNDLES, type Tier, type TierLimits, type TopupBundleId } from "@/lib/tier-limits";
import type { UsageSummary } from "@/lib/usage";

/**
 * /topup — dedicated page for the 3 topup bundles. Paid users only.
 * Free/anon users get redirected to /pricing (which has the upgrade plans).
 */

export const Route = createFileRoute("/topup")({
  head: () => ({ meta: [{ title: "شحن إضافي · Eshfaa" }] }),
  component: TopupPage,
});

function TopupPage() {
  const navigate = useNavigate();
  const { data: session, isPending } = useSession();
  const { dict } = useT();
  const du = dict.usage;
  const [usage, setUsage] = useState<{ tier: Tier; limits: TierLimits; usage: UsageSummary | null } | null>(null);
  const [loading, setLoading] = useState<string | null>(null);
  const [loadingUsage, setLoadingUsage] = useState(true);

  useEffect(() => {
    if (!isPending && !session?.user) void navigate({ to: "/login" });
  }, [isPending, session?.user, navigate]);

  useEffect(() => {
    if (!session?.user) return;
    fetch("/api/usage")
      .then(r => r.ok ? r.json() : null)
      .then((u: { tier: Tier; limits: TierLimits; usage: UsageSummary | null } | null) => {
        if (u) setUsage(u);
      })
      .catch(() => {})
      .finally(() => setLoadingUsage(false));
  }, [session?.user]);

  // Redirect non-paid users to /pricing (they should upgrade first, not topup)
  useEffect(() => {
    if (!loadingUsage && usage && usage.tier !== "monthly" && usage.tier !== "annual" && usage.tier !== "lifetime") {
      toast.info("الشحن الإضافي متاح للمشتركين فقط — يرجى الترقية إلى باقة مدفوعة أولاً");
      void navigate({ to: "/pricing" });
    }
  }, [loadingUsage, usage, navigate]);

  async function handleBuy(bundleId: TopupBundleId) {
    setLoading(bundleId);
    try {
      const res = await fetch("/api/payment-create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan: bundleId }),
      });
      if (res.status === 403) {
        const data = await res.json().catch(() => null) as { error?: string; message?: string } | null;
        if (data?.error === "profile_incomplete") {
          toast.error(data.message ?? "أكمل بياناتك أولاً");
          void navigate({ to: "/profile" });
          setLoading(null);
          return;
        }
      }
      if (!res.ok) throw new Error("Failed");
      const { iframeUrl } = (await res.json()) as { iframeUrl: string };
      window.location.href = iframeUrl;
    } catch {
      toast.error("حدث خطأ، يرجى المحاولة مرة أخرى");
      setLoading(null);
    }
  }

  const TOPUP_DISPLAY: Record<TopupBundleId, { title: string; subtitle: string; badge?: string; highlight?: boolean }> = {
    topup_single: { title: du.bundleSingleTitle, subtitle: du.bundleSingleSubtitle },
    topup_triple: { title: du.bundleTripleTitle, subtitle: du.bundleTripleSubtitle, badge: du.bundleMostPopular, highlight: true },
    topup_mega:   { title: du.bundleMegaTitle,   subtitle: du.bundleMegaSubtitle,   badge: du.bundleBestValue },
  };

  if (isPending || loadingUsage) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="size-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 py-12" dir="rtl">
      {/* Header */}
      <div className="text-center mb-10">
        <div className="inline-flex items-center gap-2 text-xs font-semibold text-primary mb-3 px-3 py-1 rounded-full bg-primary/10">
          <Plus className="size-3.5" /> {du.topup}
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight mb-3">
          {du.bundleHeader}
        </h1>
        <p className="text-sm sm:text-base text-muted-foreground max-w-lg mx-auto">
          {du.bundleSubheader}
        </p>
      </div>

      {/* Current usage snapshot */}
      {usage && usage.usage && (
        <div className="mb-8 rounded-2xl border border-border/60 bg-card p-5 shadow-sm max-w-xl mx-auto">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Crown className="size-4 text-primary" />
              <span className="text-sm font-semibold">{du.tier}:</span>
              <span className="text-sm font-bold text-primary">
                {usage.tier === "monthly"  ? du.tierMonthly :
                 usage.tier === "annual"   ? du.tierAnnual :
                                              du.tierLifetime}
              </span>
            </div>
          </div>
          <div className="space-y-2.5">
            <UsageBar
              label={du.tokens}
              scope={du.thisMonth}
              used={usage.usage.tokens.monthlyUsed}
              cap={usage.usage.tokens.monthlyCap}
              unit="tokens"
              compact
            />
            {usage.limits.voiceEnabled && (
              <UsageBar
                label={du.voice}
                scope={du.thisMonth}
                used={usage.usage.voice.monthlyUsed}
                cap={usage.usage.voice.monthlyCap}
                unit="minutes"
                compact
              />
            )}
          </div>
        </div>
      )}

      {/* Bundle cards */}
      <div className="grid sm:grid-cols-3 gap-4 max-w-4xl mx-auto">
        {(Object.values(TOPUP_BUNDLES) as typeof TOPUP_BUNDLES[TopupBundleId][]).map((bundle) => {
          const meta = TOPUP_DISPLAY[bundle.id];
          const isLoading = loading === bundle.id;
          return (
            <div key={bundle.id}
              className={`relative rounded-2xl border p-6 flex flex-col transition-all hover:-translate-y-1 hover:shadow-xl ${
                meta.highlight
                  ? "border-primary/50 bg-primary/5 ring-2 ring-primary/20"
                  : "border-border/60 bg-card"
              }`}>
              {meta.badge && (
                <span className={`absolute -top-3 right-5 px-3 py-1 rounded-full text-[10px] font-bold shadow ${
                  meta.highlight ? "bg-primary text-primary-foreground" : "bg-emerald-500 text-white"
                }`}>
                  {meta.badge}
                </span>
              )}

              <h3 className="font-bold text-lg mb-1">{meta.title}</h3>
              <p className="text-xs text-muted-foreground mb-4 leading-relaxed">{meta.subtitle}</p>

              <div className="flex items-baseline gap-1 mb-2">
                <span className="text-4xl font-extrabold">{bundle.priceSar}</span>
                <span className="text-base font-semibold text-muted-foreground">ر.س</span>
              </div>

              {bundle.savingsSar > 0 ? (
                <p className="text-xs font-semibold text-emerald-600 mb-5 inline-flex items-center gap-1">
                  <Sparkles className="size-3" /> {du.bundleSave} {bundle.savingsSar} ر.س
                </p>
              ) : (
                <div className="mb-5" />
              )}

              <button
                type="button"
                disabled={loading !== null}
                onClick={() => void handleBuy(bundle.id)}
                className={`mt-auto w-full rounded-full py-3 text-sm font-bold transition-all disabled:opacity-60 ${
                  meta.highlight
                    ? "bg-primary text-primary-foreground hover:opacity-90"
                    : "bg-foreground text-background hover:opacity-90"
                }`}>
                {isLoading ? du.bundlePreparing : `${du.bundleBuy} — ${bundle.priceSar} ر.س`}
              </button>
            </div>
          );
        })}
      </div>

      {/* Cancel / pause via WhatsApp */}
      <p className="text-center text-xs text-muted-foreground mt-8">
        {du.bundleCancelHint}{" "}
        <a href="https://wa.me/966537445169" target="_blank" rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-primary hover:underline font-semibold">
          <MessageCircleQuestion className="size-3" /> {du.bundleCancelLink}
        </a>
      </p>

      {/* Trust line */}
      <p className="text-center text-xs text-muted-foreground mt-4">
        🔒 الدفع آمن عبر Paymob · فيزا · ماستركارد · Apple Pay
      </p>

      {/* Back link */}
      <div className="text-center mt-8">
        <Link to="/pricing" className="text-xs text-muted-foreground hover:text-foreground hover:underline">
          ← العودة إلى الباقات
        </Link>
      </div>
    </div>
  );
}
