import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { useSession, updateUser } from "@/lib/auth-client";
import { toast } from "sonner";
import { useT } from "@/i18n";
import {
  User, MapPin, Phone, Heart, Pill, ShieldCheck,
  Activity, CheckCircle2, Crown, CreditCard, BarChart3,
  Receipt, MessageCircleQuestion, IdCard,
} from "lucide-react";
import UsageBar from "@/components/UsageBar";
import { TOPUP_BUNDLES, type TierLimits, type Tier, type TopupBundleId } from "@/lib/tier-limits";
import type { UsageSummary, TopupHistoryEntry } from "@/lib/usage";

export const Route = createFileRoute("/profile")({
  head: () => ({ meta: [{ title: "My Profile · Eshfaa" }] }),
  component: ProfilePage,
});

type Condition = "healthy" | "diabetes" | "hypertension" | "respiratory" | "kidney" | "pregnant";
type Mobility  = "independent" | "cane" | "wheelchair";
type DiabetesType = "type1" | "type2" | "insulin";
type Insurance = "none" | "national" | "private" | "travel" | "company" | "";

interface HealthProfile {
  registrationType: "self" | "family";
  age: string;
  gender: "male" | "female" | "";
  location: string;
  emergencyContact: string;
  conditions: Condition[];
  diabetesType: DiabetesType | "";
  mobility: Mobility;
  medications: string;
  allergies: string;
  healthInsurance: Insurance;
  // Mandatory verification fields
  nationalId: string;
  insuranceCompany: string;
  insurancePolicyNumber: string;
}

const DEFAULT: HealthProfile = {
  registrationType: "self", age: "", gender: "", location: "",
  emergencyContact: "", conditions: [], diabetesType: "",
  mobility: "independent", medications: "", allergies: "", healthInsurance: "",
  nationalId: "", insuranceCompany: "", insurancePolicyNumber: "",
};

const SAUDI_ID_REGEX = /^[12]\d{9}$/;

function SectionCard({ icon: Icon, title, children }: { icon: React.ElementType; title: string; children: React.ReactNode }) {
  return (
    <div className="bg-card rounded-2xl border border-border/60 p-5 shadow-sm space-y-4">
      <div className="flex items-center gap-2 pb-1 border-b border-border/40">
        <Icon className="size-4 text-primary shrink-0" />
        <h2 className="text-sm font-semibold text-foreground">{title}</h2>
      </div>
      {children}
    </div>
  );
}

function ProfilePage() {
  const { dict, dir } = useT();
  const t = dict.auth.register;
  const du = dict.usage;
  const navigate = useNavigate();
  const { data: session, isPending } = useSession();
  const user = session?.user;

  const [displayName, setDisplayName] = useState("");
  const [profile, setProfile] = useState<HealthProfile>(DEFAULT);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [usage, setUsage] = useState<{ tier: Tier; limits: TierLimits; usage: UsageSummary | null; recentTopups: TopupHistoryEntry[] } | null>(null);

  // Subscription state derived from usage.tier — no separate fetch needed.
  const isPaid = usage ? (usage.tier === "monthly" || usage.tier === "annual" || usage.tier === "lifetime") : false;
  const planLabel =
    usage?.tier === "lifetime" ? "مدى الحياة" :
    usage?.tier === "annual"   ? "سنوي" :
    usage?.tier === "monthly"  ? "شهري" : "";

  useEffect(() => { if (!isPending && !user) void navigate({ to: "/login" }); }, [isPending, user, navigate]);
  useEffect(() => { if (user?.name) setDisplayName(user.name); }, [user?.name]);

  useEffect(() => {
    if (!user) return;
    void Promise.all([
      // Load health profile
      fetch("/api/profile").then(r => r.ok ? r.json() : null).then((data: Record<string, unknown> | null) => {
        if (data) setProfile({
          registrationType: (data.registrationType as "self" | "family") ?? "self",
          age: data.age ? String(data.age) : "",
          gender: (data.gender as "male" | "female" | "") ?? "",
          location: (data.location as string) ?? "",
          emergencyContact: (data.emergencyContact as string) ?? "",
          conditions: data.healthConditions ? (JSON.parse(data.healthConditions as string) as Condition[]) : [],
          diabetesType: (data.diabetesType as DiabetesType | "") ?? "",
          mobility: (data.mobilityStatus as Mobility) ?? "independent",
          medications: (data.medications as string) ?? "",
          allergies: (data.allergies as string) ?? "",
          healthInsurance: (data.healthInsurance as Insurance) ?? "",
          nationalId: (data.nationalId as string) ?? "",
          insuranceCompany: (data.insuranceCompany as string) ?? "",
          insurancePolicyNumber: (data.insurancePolicyNumber as string) ?? "",
        });
      }).catch(() => {}),
      // Load usage counters + tier + topup history in one call.
      // Subscription state is derived from `usage.tier` — no separate /api/payment-status fetch.
      fetch("/api/usage").then(r => r.ok ? r.json() : null)
        .then((u: { tier: Tier; limits: TierLimits; usage: UsageSummary | null; recentTopups: TopupHistoryEntry[] } | null) => {
          if (u) setUsage(u);
        }).catch(() => {}),
    ]).finally(() => setLoading(false));
  }, [user]);

  function toggleCondition(c: Condition) {
    setProfile(p => ({
      ...p,
      conditions: p.conditions.includes(c) ? p.conditions.filter(x => x !== c) : [...p.conditions, c],
      diabetesType: c === "diabetes" && p.conditions.includes("diabetes") ? "" : p.diabetesType,
    }));
  }

  async function save() {
    // ── Client-side validation: National ID format ─────────────────────────
    if (profile.nationalId && !SAUDI_ID_REGEX.test(profile.nationalId.trim())) {
      toast.error(t.nationalIdInvalid);
      return;
    }

    setSaving(true);
    try {
      const [res] = await Promise.all([
        fetch("/api/profile", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(profile),
        }),
        displayName.trim() && displayName.trim() !== user?.name
          ? updateUser({ name: displayName.trim() })
          : Promise.resolve(),
      ]);
      if (res.ok) {
        toast.success("تم حفظ الملف الشخصي ✓");
      } else {
        // Backend returns specific error messages for duplicate IDs / invalid format
        const data = await res.json().catch(() => null) as { message?: string } | null;
        toast.error(data?.message ?? "فشل الحفظ.");
      }
    } catch { toast.error("خطأ في الشبكة."); }
    setSaving(false);
  }

  if (isPending || loading) {
    return <div className="min-h-screen flex items-center justify-center"><div className="size-8 border-2 border-primary border-t-transparent rounded-full animate-spin" /></div>;
  }

  const hasDiabetes = profile.conditions.includes("diabetes");
  const initials = (user?.name ?? "?").split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase();
  const conditionList: { key: Condition; label: string }[] = [
    { key: "healthy", label: t.healthy }, { key: "diabetes", label: t.diabetes },
    { key: "hypertension", label: t.hypertension }, { key: "respiratory", label: t.respiratory },
    { key: "kidney", label: t.kidney }, { key: "pregnant", label: t.pregnant },
  ];
  const insuranceOptions: { val: Insurance; label: string }[] = [
    { val: "none", label: t.insuranceNone }, { val: "national", label: t.insuranceNational },
    { val: "private", label: t.insurancePrivate }, { val: "travel", label: t.insuranceTravel },
    { val: "company", label: t.insuranceCompany },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-muted/20 to-background px-4 py-10" dir={dir}>
      <div className="mx-auto max-w-2xl space-y-5">

        {/* ── Hero card ── */}
        <div className="bg-eshfaa-gradient rounded-3xl p-6 text-white shadow-eshfaa-glow">
          <div className="flex items-center gap-4">
            <div className="size-16 rounded-full bg-white/20 flex items-center justify-center text-2xl font-bold shrink-0">
              {initials}
            </div>
            <div className="flex-1 min-w-0">
              <div className="font-bold text-xl leading-tight">{user?.name}</div>
              <div className="text-white/70 text-sm mt-0.5">{user?.email}</div>
            </div>
            {isPaid ? (
              <span className="inline-flex items-center gap-1.5 bg-white/20 px-3 py-1.5 rounded-full text-xs font-semibold">
                <Crown className="size-3.5" />
                {planLabel}
              </span>
            ) : (
              <Link to="/pricing" className="inline-flex items-center gap-1.5 bg-white/20 hover:bg-white/30 px-3 py-1.5 rounded-full text-xs font-semibold transition-colors">
                <CreditCard className="size-3.5" /> ترقية
              </Link>
            )}
          </div>
        </div>

        {/* ── Verification (mandatory before AI / promo redemption) ── */}
        <SectionCard icon={IdCard} title={t.verificationTitle}>
          <p className="text-xs text-muted-foreground -mt-1">{t.verificationSubtitle}</p>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">
              {t.nationalId} <span className="text-red-500">*</span>
            </label>
            <input
              value={profile.nationalId}
              onChange={e => setProfile(p => ({ ...p, nationalId: e.target.value.replace(/\D/g, "").slice(0, 10) }))}
              placeholder={t.nationalIdPlaceholder}
              inputMode="numeric"
              maxLength={10}
              dir="ltr"
              className={`w-full rounded-xl border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 ${
                profile.nationalId && !SAUDI_ID_REGEX.test(profile.nationalId)
                  ? "border-red-400 focus:ring-red-300"
                  : "border-border/70"
              }`}
            />
            {profile.nationalId && !SAUDI_ID_REGEX.test(profile.nationalId) && (
              <p className="text-[10px] text-red-500">{t.nationalIdInvalid}</p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">
                {t.insuranceCompanyName} <span className="text-red-500">*</span>
              </label>
              <input
                value={profile.insuranceCompany}
                onChange={e => setProfile(p => ({ ...p, insuranceCompany: e.target.value }))}
                placeholder={t.insuranceCompanyPlaceholder}
                list="insurance-companies"
                className="w-full rounded-xl border border-border/70 bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
              <datalist id="insurance-companies">
                <option value="بوبا العربية" />
                <option value="التعاونية" />
                <option value="ميدغلف" />
                <option value="سلامة" />
                <option value="ولاء للتأمين" />
                <option value="الراجحي تكافل" />
                <option value="الدرع العربي" />
                <option value="الأهلي تكافل" />
              </datalist>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">
                {t.policyNumber} <span className="text-red-500">*</span>
              </label>
              <input
                value={profile.insurancePolicyNumber}
                onChange={e => setProfile(p => ({ ...p, insurancePolicyNumber: e.target.value }))}
                placeholder={t.policyNumberPlaceholder}
                dir="ltr"
                className="w-full rounded-xl border border-border/70 bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>
          </div>
        </SectionCard>

        {/* ── Usage this period ── */}
        {usage && usage.usage && (
          <SectionCard icon={BarChart3} title={du.title}>
            <div className="flex items-center justify-between -mt-1">
              <div className="text-xs text-muted-foreground">{du.tier}</div>
              <span className="text-xs font-semibold inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-primary/10 text-primary">
                <Crown className="size-3" />
                {usage.tier === "anon"     ? du.tierAnon :
                 usage.tier === "free"     ? du.tierFree :
                 usage.tier === "monthly"  ? du.tierMonthly :
                 usage.tier === "annual"   ? du.tierAnnual :
                                              du.tierLifetime}
              </span>
            </div>

            <div className="space-y-3">
              <UsageBar
                label={du.tokens}
                scope={du.thisMonth}
                used={usage.usage.tokens.monthlyUsed}
                cap={usage.usage.tokens.monthlyCap}
                unit="tokens"
              />
              {usage.limits.dailyTokens > 0 && usage.usage.tokens.dailyCap > 0 && (
                <UsageBar
                  label={du.tokens}
                  scope={du.today}
                  used={usage.usage.tokens.dailyUsed}
                  cap={usage.usage.tokens.dailyCap}
                  unit="tokens"
                  compact
                />
              )}
            </div>

            {usage.limits.voiceEnabled && (
              <div className="space-y-3">
                <UsageBar
                  label={du.voice}
                  scope={du.thisMonth}
                  used={usage.usage.voice.monthlyUsed}
                  cap={usage.usage.voice.monthlyCap}
                  unit="minutes"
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
              </div>
            )}

            <div className="flex flex-wrap gap-2 pt-1">
              {usage.tier === "free" && (
                <Link to="/pricing" className="text-xs px-3 py-1.5 rounded-full bg-eshfaa-gradient text-white font-semibold">
                  {du.upgrade}
                </Link>
              )}
              {(usage.tier === "monthly" || usage.tier === "annual" || usage.tier === "lifetime") && (
                <Link to="/pricing" className="text-xs px-3 py-1.5 rounded-full border border-border font-semibold">
                  {du.topup}
                </Link>
              )}
            </div>
          </SectionCard>
        )}

        {/* ── Top-up history (paid users with at least one topup) ── */}
        {usage && usage.recentTopups.length > 0 && (
          <SectionCard icon={Receipt} title="سجل عمليات الشحن الإضافي">
            <div className="divide-y divide-border/40 -mt-1">
              {usage.recentTopups.map((topup) => {
                const bundle = TOPUP_BUNDLES[topup.plan as TopupBundleId];
                const date = new Date(topup.createdAt);
                return (
                  <div key={topup.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-semibold truncate">
                        {bundle
                          ? `${bundle.id === "topup_single" ? "شحنة واحدة" : bundle.id === "topup_triple" ? "ثلاث شحنات" : "شحنة كبرى"} — +${bundle.tokens.toLocaleString("ar-EG")} رسالة، +${Math.floor(bundle.voiceSeconds / 60)} دقيقة`
                          : "شحنة إضافية"}
                      </div>
                      <div className="text-[10px] text-muted-foreground mt-0.5">
                        {date.toLocaleString("ar-SA", { dateStyle: "medium", timeStyle: "short" })}
                      </div>
                    </div>
                    <div className="text-end shrink-0">
                      <div className="text-sm font-bold">{(topup.amountCents / 100).toFixed(0)} ر.س</div>
                      <span className={`inline-block mt-0.5 text-[10px] px-2 py-0.5 rounded-full font-semibold ${
                        topup.status === "paid"   ? "bg-emerald-100 text-emerald-700" :
                        topup.status === "failed" ? "bg-red-100 text-red-700" :
                                                    "bg-amber-100 text-amber-700"
                      }`}>
                        {topup.status === "paid" ? "مدفوع" : topup.status === "failed" ? "فشل" : "قيد المعالجة"}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
            <p className="text-xs text-muted-foreground text-center pt-2 border-t border-border/40">
              للاستفسارات أو الإلغاء{" "}
              <a href="https://wa.me/966537445169" target="_blank" rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-primary hover:underline font-semibold">
                <MessageCircleQuestion className="size-3" /> تواصل عبر واتساب
              </a>
            </p>
          </SectionCard>
        )}

        {/* ── Personal info ── */}
        <SectionCard icon={User} title="المعلومات الشخصية">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">{t.fullName}</label>
            <input value={displayName} onChange={e => setDisplayName(e.target.value)}
              placeholder={t.namePlaceholder}
              className="w-full rounded-xl border border-border/70 bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">{t.age}</label>
              <input type="number" min="1" max="120" value={profile.age}
                onChange={e => setProfile(p => ({ ...p, age: e.target.value }))}
                className="w-full rounded-xl border border-border/70 bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30" dir="ltr" />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">{t.gender}</label>
              <div className="flex gap-2">
                {(["male", "female"] as const).map(g => (
                  <button key={g} type="button" onClick={() => setProfile(p => ({ ...p, gender: g }))}
                    className={`flex-1 py-2 rounded-xl border text-sm font-medium transition-colors ${profile.gender === g ? "bg-primary text-primary-foreground border-primary" : "bg-background border-border/70 hover:bg-muted"}`}>
                    {g === "male" ? t.male : t.female}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {(["self", "family"] as const).map(v => (
              <button key={v} type="button" onClick={() => setProfile(p => ({ ...p, registrationType: v }))}
                className={`py-2.5 rounded-xl border text-sm font-medium transition-colors ${profile.registrationType === v ? "bg-primary text-primary-foreground border-primary" : "bg-background border-border/70 hover:bg-muted"}`}>
                {v === "self" ? t.forMyself : t.forFamily}
              </button>
            ))}
          </div>
        </SectionCard>

        {/* ── Location & emergency ── */}
        <SectionCard icon={MapPin} title="الموقع والطوارئ">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">{t.location}</label>
            <input value={profile.location} placeholder={t.locationPlaceholder}
              onChange={e => setProfile(p => ({ ...p, location: e.target.value }))}
              className="w-full rounded-xl border border-border/70 bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30" />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">{t.emergencyContact}</label>
            <input type="tel" value={profile.emergencyContact} placeholder={t.emergencyPlaceholder}
              onChange={e => setProfile(p => ({ ...p, emergencyContact: e.target.value }))}
              className="w-full rounded-xl border border-border/70 bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30" dir="ltr" />
          </div>
        </SectionCard>

        {/* ── Health conditions ── */}
        <SectionCard icon={Heart} title={t.conditions}>
          <div className="grid grid-cols-2 gap-2">
            {conditionList.map(({ key, label }) => (
              <button key={key} type="button" onClick={() => toggleCondition(key)}
                className={`flex items-center gap-2 text-start px-3 py-2.5 rounded-xl border text-sm transition-colors ${profile.conditions.includes(key) ? "bg-primary/10 border-primary text-primary font-medium" : "bg-background border-border/70 hover:bg-muted"}`}>
                {profile.conditions.includes(key) && <CheckCircle2 className="size-3.5 shrink-0" />}
                {label}
              </button>
            ))}
          </div>
          {hasDiabetes && (
            <div className="space-y-1.5 ps-1">
              <label className="text-xs text-muted-foreground font-medium">{t.diabetesType}</label>
              <div className="flex gap-2 flex-wrap">
                {(["type1", "type2", "insulin"] as DiabetesType[]).map(dt => (
                  <button key={dt} type="button" onClick={() => setProfile(p => ({ ...p, diabetesType: dt }))}
                    className={`px-3 py-1.5 rounded-full border text-xs font-medium transition-colors ${profile.diabetesType === dt ? "bg-primary text-primary-foreground border-primary" : "bg-background border-border/70 hover:bg-muted"}`}>
                    {dt === "type1" ? t.type1 : dt === "type2" ? t.type2 : t.onInsulin}
                  </button>
                ))}
              </div>
            </div>
          )}
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">{t.mobility}</label>
            <div className="grid grid-cols-3 gap-2">
              {(["independent", "cane", "wheelchair"] as Mobility[]).map(m => (
                <button key={m} type="button" onClick={() => setProfile(p => ({ ...p, mobility: m }))}
                  className={`py-2.5 rounded-xl border text-xs font-medium transition-colors ${profile.mobility === m ? "bg-primary text-primary-foreground border-primary" : "bg-background border-border/70 hover:bg-muted"}`}>
                  {m === "independent" ? t.independent : m === "cane" ? t.cane : t.wheelchair}
                </button>
              ))}
            </div>
          </div>
        </SectionCard>

        {/* ── Medications & allergies ── */}
        <SectionCard icon={Pill} title={t.medications}>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">{t.medications}</label>
            <textarea rows={2} value={profile.medications} placeholder={t.medicationsPlaceholder}
              onChange={e => setProfile(p => ({ ...p, medications: e.target.value }))}
              className="w-full rounded-xl border border-border/70 bg-background px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary/30" />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">{t.allergies}</label>
            <input value={profile.allergies} placeholder={t.allergiesPlaceholder}
              onChange={e => setProfile(p => ({ ...p, allergies: e.target.value }))}
              className="w-full rounded-xl border border-border/70 bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30" />
          </div>
        </SectionCard>

        {/* ── Insurance ── */}
        <SectionCard icon={ShieldCheck} title={t.insurance}>
          <div className="grid grid-cols-2 gap-2">
            {insuranceOptions.map(({ val, label }) => (
              <button key={val} type="button" onClick={() => setProfile(p => ({ ...p, healthInsurance: val }))}
                className={`rounded-xl border px-3 py-2.5 text-sm text-start transition-colors ${profile.healthInsurance === val ? "border-primary bg-primary/10 text-primary font-semibold" : "border-border/60 bg-background hover:bg-muted"}`}>
                {label}
              </button>
            ))}
          </div>
        </SectionCard>

        {/* ── Subscription ── */}
        <SectionCard icon={Activity} title="الاشتراك">
          {isPaid ? (
            <div className="flex items-center justify-between rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200/60 px-4 py-3">
              <div className="flex items-center gap-2">
                <Crown className="size-4 text-emerald-600 dark:text-emerald-400" />
                <span className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">
                  اشتراك {planLabel}
                </span>
              </div>
              <span className="text-xs text-emerald-600 bg-emerald-100 dark:bg-emerald-900/50 px-2 py-0.5 rounded-full font-medium">مفعّل</span>
            </div>
          ) : (
            <div className="flex items-center justify-between rounded-xl bg-muted/40 border border-border/60 px-4 py-3">
              <span className="text-sm text-muted-foreground">لا يوجد اشتراك نشط</span>
              <Link to="/pricing" className="text-xs text-primary font-semibold hover:underline">ترقية الآن</Link>
            </div>
          )}
        </SectionCard>

        {/* ── Save ── */}
        <button type="button" onClick={() => void save()} disabled={saving}
          className="w-full py-3.5 rounded-full bg-primary text-primary-foreground text-sm font-bold hover:bg-primary/90 disabled:opacity-50 transition-colors shadow-sm">
          {saving ? t.saving : t.save}
        </button>

      </div>
    </div>
  );
}
