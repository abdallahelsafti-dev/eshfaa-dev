import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Loader2, CheckCircle2, MessageCircle } from "lucide-react";
import type { Tier, TierLimits, TopupBundleId } from "@/lib/tier-limits";
import { TOPUP_BUNDLES } from "@/lib/tier-limits";
import type { UsageSummary, TopupHistoryEntry } from "@/lib/usage";

export const Route = createFileRoute("/payment-success")({
  head: () => ({ meta: [{ title: "Payment Successful · Eshfaa" }] }),
  component: PaymentSuccess,
});

interface UsageResponse {
  tier: Tier;
  limits: TierLimits;
  usage: UsageSummary | null;
  recentTopups: TopupHistoryEntry[];
  authenticated: boolean;
}

function PaymentSuccess() {
  // Track whether the payment was a topup and which bundle (so we can show the grant amount)
  // We discover this by polling /api/usage and looking for a `paid` topup created in the last 60s.
  const [confirmedTopup, setConfirmedTopup] = useState<{ bundle: TopupBundleId; tokens: number; voiceSeconds: number } | null>(null);
  const [waiting, setWaiting] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const delays = [1000, 2500, 4000, 6000]; // total ~13.5s
    let lastSeenTopupIds = new Set<string>();

    async function poll() {
      try {
        const res = await fetch("/api/usage");
        if (!res.ok) return null;
        const data = await res.json() as UsageResponse;
        return data;
      } catch { return null; }
    }

    async function loop() {
      // Snapshot existing topup IDs so we only detect ones that landed during this visit.
      const initial = await poll();
      if (initial?.recentTopups) {
        lastSeenTopupIds = new Set(
          initial.recentTopups.filter(t => t.status === "paid").map(t => t.id)
        );
      }

      for (const d of delays) {
        if (cancelled) return;
        await new Promise(r => setTimeout(r, d));
        if (cancelled) return;
        const data = await poll();
        if (!data) continue;
        // Look for a newly-paid topup
        const fresh = data.recentTopups.find(
          t => t.status === "paid" && !lastSeenTopupIds.has(t.id)
        );
        if (fresh) {
          const bundle = TOPUP_BUNDLES[fresh.plan as TopupBundleId];
          if (bundle) {
            setConfirmedTopup({
              bundle: bundle.id,
              tokens: bundle.tokens,
              voiceSeconds: bundle.voiceSeconds,
            });
          }
          setWaiting(false);
          return;
        }
      }
      // Timeout — show generic success
      setWaiting(false);
    }

    void loop();
    return () => { cancelled = true; };
  }, []);

  return (
    <div className="min-h-[60vh] flex items-center justify-center px-4" dir="rtl">
      <div className="text-center max-w-md">
        {waiting ? (
          <>
            <div className="size-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-6">
              <Loader2 className="size-8 text-primary animate-spin" />
            </div>
            <h1 className="text-2xl font-extrabold mb-3">جاري تأكيد الدفع…</h1>
            <p className="text-sm text-muted-foreground">
              يستغرق التأكيد بضع ثوانٍ فقط.
            </p>
          </>
        ) : confirmedTopup ? (
          <>
            <div className="size-16 rounded-full bg-emerald-100 dark:bg-emerald-950/40 flex items-center justify-center mx-auto mb-6">
              <CheckCircle2 className="size-9 text-emerald-600" />
            </div>
            <h1 className="text-3xl font-extrabold mb-3">تمت الشحنة بنجاح! ✨</h1>
            <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/40 p-4 my-5 text-emerald-800 dark:text-emerald-300">
              <p className="text-sm font-semibold mb-1">تم إضافة لباقتك الحالية:</p>
              <p className="text-base font-bold">
                +{confirmedTopup.tokens.toLocaleString("ar-EG")} رسالة
                <br />
                +{Math.floor(confirmedTopup.voiceSeconds / 60)} دقيقة محادثة صوتية
              </p>
            </div>
            <p className="text-xs text-muted-foreground mb-8">
              الرصيد صالح حتى نهاية الشهر الحالي.
            </p>
            <div className="flex flex-col gap-2">
              <Link to="/assistant"
                className="inline-flex items-center justify-center gap-2 rounded-full bg-primary text-primary-foreground px-8 py-3 font-semibold hover:opacity-90 transition-opacity">
                ابدأ مع المساعد الذكي ✨
              </Link>
              <Link to="/profile"
                className="inline-flex items-center justify-center gap-2 rounded-full border border-border px-8 py-2.5 text-sm font-semibold">
                عرض الاستخدام
              </Link>
            </div>
          </>
        ) : (
          <>
            <div className="text-6xl mb-6">🎉</div>
            <h1 className="text-3xl font-extrabold mb-3">تم الدفع بنجاح!</h1>
            <p className="text-muted-foreground mb-2">
              أهلاً بك في إشفاء المتميز. اشتراكك مفعّل الآن.
            </p>
            <p className="text-sm text-muted-foreground mb-2">
              ستصلك رسالة تأكيد على بريدك الإلكتروني خلال دقائق.
            </p>
            <p className="text-xs text-muted-foreground/70 mb-8 inline-flex items-center gap-1 justify-center">
              <MessageCircle className="size-3" />
              إن لم يظهر اشتراكك خلال دقيقة، حدّث الصفحة أو تواصل معنا
            </p>
            <Link to="/assistant"
              className="inline-flex items-center gap-2 rounded-full bg-primary text-primary-foreground px-8 py-3 font-semibold hover:bg-primary/90 transition-colors">
              ابدأ مع المساعد الذكي ✨
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
