import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useSession } from "@/lib/auth-client";
import { useT } from "@/i18n";
import { CheckCircle2, Zap, Infinity, Crown, Plus, MessageCircleQuestion, Calendar, Tag, X } from "lucide-react";
import UsageBar from "@/components/UsageBar";
import { type Tier, type TierLimits, type TopupBundleId } from "@/lib/tier-limits";
import type { UsageSummary } from "@/lib/usage";

export const Route = createFileRoute("/pricing")({
  head: () => ({ meta: [{ title: "Pricing · Eshfaa" }] }),
  component: PricingPage,
});

// ── Localized exclusive Hajj discount feature ─────────────────────────────────
const HAJJ_DISCOUNT: Record<string, string> = {
  ar: "خصومات حصرية على مقدمي الخدمة طوال فترة الحج",
  en: "Exclusive discounts on service providers throughout Hajj",
  ur: "حج کے دوران خدمات فراہم کنندگان پر خصوصی رعایتیں",
  hi: "हज के दौरान सेवा प्रदाताओं पर विशेष छूट",
  id: "Diskon eksklusif untuk penyedia layanan selama musim Haji",
  tr: "Hac sezonu boyunca hizmet sağlayıcılarda özel indirimler",
  fr: "Réductions exclusives chez les prestataires de services durant le Hajj",
  bn: "হজ মৌসুমে সেবা প্রদানকারীদের বিশেষ ছাড়",
};

function PricingPage() {
  const navigate = useNavigate();
  const { data: session } = useSession();
  const { dict, locale } = useT();
  const du = dict.usage;
  const hajjDiscount = HAJJ_DISCOUNT[locale] ?? HAJJ_DISCOUNT.ar;
  const [usage, setUsage] = useState<{ tier: Tier; limits: TierLimits; usage: UsageSummary | null } | null>(null);
  const [billingPeriod, setBillingPeriod] = useState<"monthly" | "annual">("annual");

  // ── Promo code state ─────────────────────────────────────────────────────
  const [promoInput, setPromoInput] = useState("");
  const [promo, setPromo] = useState<{ code: string; discountPercent: number } | null>(null);
  const [promoError, setPromoError] = useState<string | null>(null);
  const [promoLoading, setPromoLoading] = useState(false);

  async function applyPromoCode() {
    const code = promoInput.trim().toUpperCase();
    if (!code) return;
    setPromoLoading(true);
    setPromoError(null);
    try {
      const res = await fetch("/api/promo-validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, plan: billingPeriod }),
      });
      const data = await res.json() as {
        valid: boolean;
        promoCode?: { code: string; discountPercent: number };
        message?: string;
      };
      if (data.valid && data.promoCode) {
        setPromo({ code: data.promoCode.code, discountPercent: data.promoCode.discountPercent });
        setPromoError(null);
        toast.success(`تم تطبيق الخصم: ${data.promoCode.discountPercent}% ✓`);
      } else {
        setPromo(null);
        setPromoError(data.message ?? "رمز الخصم غير صالح");
      }
    } catch {
      setPromoError("خطأ في الشبكة. حاول مرة أخرى.");
    }
    setPromoLoading(false);
  }

  function clearPromo() {
    setPromo(null);
    setPromoInput("");
    setPromoError(null);
  }

  useEffect(() => {
    if (!session?.user) return;
    fetch("/api/usage").then(r => r.ok ? r.json() : null)
      .then((u: { tier: Tier; limits: TierLimits; usage: UsageSummary | null } | null) => {
        if (u) setUsage(u);
      }).catch(() => {});
  }, [session?.user]);

  const PLANS = [
    {
      id: "monthly" as const,
      icon: Zap,
      name: "الاشتراك الشهري",
      price: "49",
      currency: "ر.س",
      period: "/ شهر",
      description: "وصول كامل لخدمات الرعاية الطبية المتميزة للحجاج والمعتمرين",
      features: [
        "750,000 رسالة شهرياً مع المساعد الذكي",
        "45 دقيقة محادثة صوتية شهرياً",
        "إرشاد طبي متخصص 24/7",
        "متابعة الأمراض المزمنة",
        "تنسيق مع المستشفيات السعودية",
      ],
      accent: "blue",
      badge: null,
    },
    {
      id: "annual" as const,
      icon: Calendar,
      name: "الاشتراك السنوي",
      price: "299",
      currency: "ر.س",
      period: "/ سنة",
      description: "وفّر 49% مع الاشتراك السنوي — أفضل قيمة للمتابعة المستمرة",
      features: [
        "1.5 مليون رسالة شهرياً مع المساعد الذكي",
        "75 دقيقة محادثة صوتية شهرياً",
        "وفّر 289 ر.س مقارنة بالاشتراك الشهري",
        "كل مزايا الباقة الشهرية",
        "أولوية متقدمة في الدعم",
      ],
      accent: "purple",
      badge: "الأكثر شعبية",
    },
    {
      id: "lifetime" as const,
      icon: Infinity,
      name: "الاشتراك مدى الحياة",
      price: "499",
      currency: "ر.س",
      period: "مرة واحدة",
      description: "وصول دائم للمساعد الذكي إشفاء — ادفع مرة واستمتع للأبد",
      features: [
        "5 ملايين رسالة شهرياً",
        "60 دقيقة محادثة صوتية شهرياً",
        "وصول مدى الحياة بدون تجديد",
        "أولوية قصوى في الدعم",
        "تحديثات مجانية للأبد",
        hajjDiscount,
      ],
      accent: "emerald",
      badge: "أفضل قيمة",
    },
  ];
  const [loading, setLoading] = useState<string | null>(null);

  type PlanId = "monthly" | "annual" | "lifetime" | TopupBundleId;

  async function handleSubscribe(plan: PlanId) {
    if (!session?.user) {
      toast.error("يرجى تسجيل الدخول أولاً");
      void navigate({ to: "/login" });
      return;
    }
    setLoading(plan);
    try {
      // Only attach promo code on subscription plans (not topups)
      const isSubscription = plan === "monthly" || plan === "annual" || plan === "lifetime";
      const body: { plan: PlanId; promoCode?: string } = { plan };
      if (isSubscription && promo) body.promoCode = promo.code;

      const res = await fetch("/api/payment-create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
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

  /** Compute display price for a plan with applied promo discount. */
  function discountedDisplayPrice(originalPrice: string, planId: PlanId): { price: string; discounted: boolean } {
    const isSubscription = planId === "monthly" || planId === "annual" || planId === "lifetime";
    if (!promo || !isSubscription) return { price: originalPrice, discounted: false };
    const original = Number(originalPrice);
    if (Number.isNaN(original)) return { price: originalPrice, discounted: false };
    const after = Math.round(original * (100 - promo.discountPercent) / 100);
    return { price: String(after), discounted: true };
  }

  // Topup bundles now live on /topup — see src/routes/topup.tsx

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-16" dir="rtl">
      {/* Header */}
      <div className="text-center mb-14">
        <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight mb-4">
          اختر خطتك الصحية
        </h1>
        <p className="text-lg text-muted-foreground max-w-xl mx-auto">
          احصل على رعاية صحية متميزة لرحلتك المباركة مع مساعد إشفاء الذكي
        </p>
      </div>

      {/* Current tier + usage (logged-in only) */}
      {usage && usage.usage && (
        <div className="mb-8 rounded-2xl border border-border/60 bg-card p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Crown className="size-4 text-primary" />
              <span className="text-sm font-semibold">{du.tier}:</span>
              <span className="text-sm font-bold text-primary">
                {usage.tier === "anon"     ? du.tierAnon :
                 usage.tier === "free"     ? du.tierFree :
                 usage.tier === "monthly"  ? du.tierMonthly :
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
            {usage.usage.tokens.dailyCap > 0 && (
              <UsageBar
                label={du.tokens}
                scope={du.today}
                used={usage.usage.tokens.dailyUsed}
                cap={usage.usage.tokens.dailyCap}
                unit="tokens"
                compact
              />
            )}
            {usage.limits.voiceEnabled && (
              <>
                <UsageBar
                  label={du.voice}
                  scope={du.thisMonth}
                  used={usage.usage.voice.monthlyUsed}
                  cap={usage.usage.voice.monthlyCap}
                  unit="minutes"
                  compact
                />
                {usage.usage.voice.dailyCap > 0 && (
                  <UsageBar
                    label={du.voice}
                    scope={du.today}
                    used={usage.usage.voice.dailyUsed}
                    cap={usage.usage.voice.dailyCap}
                    unit="minutes"
                    compact
                  />
                )}
              </>
            )}
          </div>
        </div>
      )}

      {/* Promo code input — only shown when logged in */}
      {session?.user && (
        <div className="max-w-md mx-auto mb-6">
          <div className="rounded-2xl border border-dashed border-primary/30 bg-primary/5 p-4">
            <div className="flex items-center gap-2 mb-2">
              <Tag className="size-4 text-primary" />
              <span className="text-sm font-semibold">{du.bundleHeader === "احتجت لرصيد إضافي؟" ? "هل لديك رمز خصم؟" : "Got a promo code?"}</span>
            </div>
            {promo ? (
              <div className="flex items-center justify-between bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-300/40 rounded-xl px-3 py-2.5">
                <div className="flex items-center gap-2 min-w-0">
                  <CheckCircle2 className="size-4 text-emerald-600 shrink-0" />
                  <span className="text-sm font-bold text-emerald-700 dark:text-emerald-400 truncate">
                    {promo.code} · {promo.discountPercent}% خصم
                  </span>
                </div>
                <button type="button" onClick={clearPromo}
                  className="shrink-0 p-1 hover:bg-emerald-100 dark:hover:bg-emerald-900/40 rounded-full text-emerald-700 dark:text-emerald-400">
                  <X className="size-4" />
                </button>
              </div>
            ) : (
              <>
                <div className="flex gap-2">
                  <input
                    value={promoInput}
                    onChange={e => setPromoInput(e.target.value.toUpperCase())}
                    onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); void applyPromoCode(); } }}
                    placeholder="XXXX-XXXX"
                    disabled={promoLoading}
                    className="flex-1 rounded-xl border border-border bg-background px-3 py-2 text-sm font-mono uppercase focus:outline-none focus:ring-2 focus:ring-primary/30"
                    dir="ltr"
                  />
                  <button
                    type="button"
                    onClick={() => void applyPromoCode()}
                    disabled={promoLoading || !promoInput.trim()}
                    className="shrink-0 rounded-xl bg-primary text-primary-foreground px-4 text-sm font-bold hover:opacity-90 disabled:opacity-60 transition-opacity">
                    {promoLoading ? "..." : "تطبيق"}
                  </button>
                </div>
                {promoError && <p className="text-xs text-red-500 mt-2">{promoError}</p>}
                <p className="text-[10px] text-muted-foreground mt-2">يطبّق على الاشتراك الأول فقط (شهري/سنوي/مدى الحياة)</p>
              </>
            )}
          </div>
        </div>
      )}

      {/* Billing-period toggle (Monthly ↔ Annual). Lifetime stays as a sibling card. */}
      <div className="flex justify-center mb-6">
        <div className="inline-flex items-center bg-muted/60 rounded-full p-1">
          <button
            type="button"
            onClick={() => setBillingPeriod("monthly")}
            className={`relative px-5 py-1.5 rounded-full text-sm font-semibold transition-all ${
              billingPeriod === "monthly"
                ? "bg-background shadow text-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}>
            شهري
          </button>
          <button
            type="button"
            onClick={() => setBillingPeriod("annual")}
            className={`relative px-5 py-1.5 rounded-full text-sm font-semibold transition-all flex items-center gap-1.5 ${
              billingPeriod === "annual"
                ? "bg-background shadow text-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}>
            سنوي
            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-emerald-500 text-white">
              -49%
            </span>
          </button>
        </div>
      </div>

      {/* Plans */}
      <div className="grid md:grid-cols-2 gap-5 max-w-3xl mx-auto">
        {PLANS.filter(p => p.id === "lifetime" || p.id === billingPeriod).map((plan) => {
          const Icon = plan.icon;
          // Narrow `accent` to the strict union so the lookup below can't be undefined.
          const accent = plan.accent as "blue" | "purple" | "emerald";
          const ACCENT_MAP = {
            blue: {
              card:   "border-blue-400/30 bg-gradient-to-br from-blue-500/5 to-blue-300/5",
              icon:   "bg-blue-100/80 text-blue-600",
              check:  "text-blue-500",
              button: "bg-blue-600 hover:bg-blue-700 text-white shadow-lg shadow-blue-200",
              badge:  "bg-blue-500",
            },
            purple: {
              card:   "border-purple-400/50 bg-gradient-to-br from-purple-500/5 to-purple-300/5 ring-2 ring-purple-300/30",
              icon:   "bg-purple-100/80 text-purple-600",
              check:  "text-purple-500",
              button: "bg-purple-600 hover:bg-purple-700 text-white shadow-lg shadow-purple-200",
              badge:  "bg-purple-500",
            },
            emerald: {
              card:   "border-emerald-400/50 bg-gradient-to-br from-emerald-500/5 to-emerald-300/5",
              icon:   "bg-emerald-100/80 text-emerald-600",
              check:  "text-emerald-500",
              button: "bg-emerald-500 hover:bg-emerald-600 text-white shadow-lg shadow-emerald-200",
              badge:  "bg-emerald-500",
            },
          } as const;
          const accentClasses = ACCENT_MAP[accent];

          return (
            <div key={plan.id}
              className={`relative rounded-3xl border p-7 flex flex-col transition-all hover:-translate-y-1 hover:shadow-xl ${accentClasses.card}`}>
              {plan.badge && (
                <span className={`absolute -top-3 right-7 px-3 py-1 rounded-full text-white text-xs font-bold shadow ${accentClasses.badge}`}>
                  {plan.badge}
                </span>
              )}
              <div className={`inline-flex p-3 rounded-2xl w-fit mb-4 ${accentClasses.icon}`}>
                <Icon className="size-6" />
              </div>
              <h2 className="text-lg font-bold mb-1">{plan.name}</h2>
              <p className="text-xs text-muted-foreground mb-5 leading-relaxed">{plan.description}</p>

              {(() => {
                const { price: dispPrice, discounted } = discountedDisplayPrice(plan.price, plan.id);
                return (
                  <div className="mb-6">
                    <div className="flex items-baseline gap-1">
                      <span className="text-4xl font-extrabold">{dispPrice}</span>
                      <span className="text-base font-semibold text-muted-foreground">{plan.currency}</span>
                      <span className="text-xs text-muted-foreground">{plan.period}</span>
                    </div>
                    {discounted && (
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-sm text-muted-foreground line-through">{plan.price} {plan.currency}</span>
                        <span className="text-xs font-bold text-emerald-600">-{promo?.discountPercent}%</span>
                      </div>
                    )}
                  </div>
                );
              })()}

              <ul className="space-y-2 mb-7 flex-1">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-start gap-2 text-xs leading-relaxed">
                    <CheckCircle2 className={`size-4 shrink-0 mt-0.5 ${accentClasses.check}`} />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>

              <button
                type="button"
                disabled={loading !== null}
                onClick={() => void handleSubscribe(plan.id)}
                className={`w-full rounded-full py-3 text-sm font-bold transition-all disabled:opacity-60 ${accentClasses.button}`}>
                {loading === plan.id ? "جارٍ التحضير…" : (() => {
                  const { price } = discountedDisplayPrice(plan.price, plan.id);
                  return `اشترك — ${price} ${plan.currency}`;
                })()}
              </button>
            </div>
          );
        })}
      </div>

      {/* Topup callout — paid users can click through to the dedicated /topup page */}
      {usage && (usage.tier === "monthly" || usage.tier === "annual" || usage.tier === "lifetime") && (
        <div className="mt-10 max-w-2xl mx-auto">
          <Link
            to="/topup"
            className="flex items-center justify-between gap-4 rounded-2xl border-2 border-dashed border-primary/30 bg-primary/5 hover:bg-primary/10 transition-colors p-5">
            <div className="flex items-start gap-3 min-w-0">
              <div className="shrink-0 inline-flex p-2.5 rounded-xl bg-primary/10 text-primary">
                <Plus className="size-5" />
              </div>
              <div className="min-w-0">
                <h3 className="text-base font-bold mb-0.5">{du.topup}</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">{du.bundleSubheader}</p>
              </div>
            </div>
            <span className="shrink-0 text-sm font-semibold text-primary">←</span>
          </Link>
        </div>
      )}

      {/* Cancel / pause via WhatsApp — shown to all paid users on /pricing */}
      {usage && (usage.tier === "monthly" || usage.tier === "annual" || usage.tier === "lifetime") && (
        <p className="text-center text-xs text-muted-foreground mt-6">
          {du.bundleCancelHint}{" "}
          <a href="https://wa.me/966537445169" target="_blank" rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-primary hover:underline font-semibold">
            <MessageCircleQuestion className="size-3" /> {du.bundleCancelLink}
          </a>
        </p>
      )}

      {/* Trust line */}
      <p className="text-center text-xs text-muted-foreground mt-10">
        🔒 الدفع آمن عبر Paymob · فيزا · ماستركارد · Apple Pay
      </p>
    </div>
  );
}
