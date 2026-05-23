import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { useSession } from "@/lib/auth-client";
import { useT } from "@/i18n";
import { CheckCircle2, Zap, Infinity } from "lucide-react";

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
  const { locale } = useT();
  const hajjDiscount = HAJJ_DISCOUNT[locale] ?? HAJJ_DISCOUNT.ar;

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
        "مساعد ذكي غير محدود",
        "إرشاد طبي متخصص 24/7",
        "متابعة الأمراض المزمنة",
        "تنسيق مع المستشفيات السعودية",
        "تقارير صحية شهرية",
      ],
      accent: "blue",
      badge: null,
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
        "كل مزايا الاشتراك الشهري",
        "وصول مدى الحياة بدون تجديد",
        "أولوية في الدعم التقني",
        "تحديثات مجانية للأبد",
        "خصم على الخدمات الإضافية",
        hajjDiscount,
      ],
      accent: "emerald",
      badge: "الأفضل قيمة",
    },
  ];
  const [loading, setLoading] = useState<string | null>(null);

  async function handleSubscribe(plan: "monthly" | "lifetime") {
    if (!session?.user) {
      toast.error("يرجى تسجيل الدخول أولاً");
      void navigate({ to: "/login" });
      return;
    }
    setLoading(plan);
    try {
      const res = await fetch("/api/payment-create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan }),
      });
      if (!res.ok) throw new Error("Failed");
      const { iframeUrl } = (await res.json()) as { iframeUrl: string };
      window.location.href = iframeUrl;
    } catch {
      toast.error("حدث خطأ، يرجى المحاولة مرة أخرى");
      setLoading(null);
    }
  }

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

      {/* Plans */}
      <div className="grid md:grid-cols-2 gap-6">
        {PLANS.map((plan) => {
          const Icon = plan.icon;
          const isEmerald = plan.accent === "emerald";
          return (
            <div key={plan.id}
              className={`relative rounded-3xl border p-8 flex flex-col transition-all hover:-translate-y-1 hover:shadow-xl ${
                isEmerald
                  ? "border-emerald-400/50 bg-gradient-to-br from-emerald-500/5 to-emerald-300/5"
                  : "border-blue-400/30 bg-gradient-to-br from-blue-500/5 to-blue-300/5"
              }`}>
              {plan.badge && (
                <span className="absolute -top-3 right-8 px-3 py-1 rounded-full bg-emerald-500 text-white text-xs font-bold shadow">
                  {plan.badge}
                </span>
              )}
              <div className={`inline-flex p-3 rounded-2xl w-fit mb-4 ${isEmerald ? "bg-emerald-100/80 text-emerald-600" : "bg-blue-100/80 text-blue-600"}`}>
                <Icon className="size-6" />
              </div>
              <h2 className="text-xl font-bold mb-1">{plan.name}</h2>
              <p className="text-sm text-muted-foreground mb-5">{plan.description}</p>

              <div className="flex items-baseline gap-1 mb-6">
                <span className="text-4xl font-extrabold">{plan.price}</span>
                <span className="text-lg font-semibold text-muted-foreground">{plan.currency}</span>
                <span className="text-sm text-muted-foreground">{plan.period}</span>
              </div>

              <ul className="space-y-2.5 mb-8 flex-1">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-center gap-2.5 text-sm">
                    <CheckCircle2 className={`size-4 shrink-0 ${isEmerald ? "text-emerald-500" : "text-blue-500"}`} />
                    {f}
                  </li>
                ))}
              </ul>

              <button
                type="button"
                disabled={loading !== null}
                onClick={() => void handleSubscribe(plan.id)}
                className={`w-full rounded-full py-3.5 text-sm font-bold transition-all disabled:opacity-60 ${
                  isEmerald
                    ? "bg-emerald-500 hover:bg-emerald-600 text-white shadow-lg shadow-emerald-200"
                    : "bg-blue-600 hover:bg-blue-700 text-white shadow-lg shadow-blue-200"
                }`}>
                {loading === plan.id ? "جارٍ التحضير…" : `اشترك الآن — ${plan.price} ${plan.currency}`}
              </button>
            </div>
          );
        })}
      </div>

      {/* Trust line */}
      <p className="text-center text-xs text-muted-foreground mt-10">
        🔒 الدفع آمن عبر Paymob · فيزا · ماستركارد · Apple Pay
      </p>
    </div>
  );
}
