import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { useSession, updateUser } from "@/lib/auth-client";
import { toast } from "sonner";
import { useT } from "@/i18n";
import {
  User, MapPin, Phone, Heart, Pill, ShieldCheck,
  Activity, CheckCircle2, Crown, CreditCard,
} from "lucide-react";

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
}

const DEFAULT: HealthProfile = {
  registrationType: "self", age: "", gender: "", location: "",
  emergencyContact: "", conditions: [], diabetesType: "",
  mobility: "independent", medications: "", allergies: "", healthInsurance: "",
};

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
  const navigate = useNavigate();
  const { data: session, isPending } = useSession();
  const user = session?.user;

  const [displayName, setDisplayName] = useState("");
  const [profile, setProfile] = useState<HealthProfile>(DEFAULT);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [subscription, setSubscription] = useState<{ plan: string; status: string } | null>(null);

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
        });
      }).catch(() => {}),
      // Load subscription
      fetch("/api/chats").then(r => {
        if (r.status === 401) return null;
        return fetch("/api/payment-status").then(r2 => r2.ok ? r2.json() : null)
          .then((sub: { plan: string; status: string } | null) => { if (sub) setSubscription(sub); })
          .catch(() => {});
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
      res.ok ? toast.success("تم حفظ الملف الشخصي ✓") : toast.error("فشل الحفظ.");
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
            {subscription?.status === "paid" ? (
              <span className="inline-flex items-center gap-1.5 bg-white/20 px-3 py-1.5 rounded-full text-xs font-semibold">
                <Crown className="size-3.5" />
                {subscription.plan === "lifetime" ? "مدى الحياة" : "مميز"}
              </span>
            ) : (
              <Link to="/pricing" className="inline-flex items-center gap-1.5 bg-white/20 hover:bg-white/30 px-3 py-1.5 rounded-full text-xs font-semibold transition-colors">
                <CreditCard className="size-3.5" /> ترقية
              </Link>
            )}
          </div>
        </div>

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
          {subscription?.status === "paid" ? (
            <div className="flex items-center justify-between rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200/60 px-4 py-3">
              <div className="flex items-center gap-2">
                <Crown className="size-4 text-emerald-600 dark:text-emerald-400" />
                <span className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">
                  {subscription.plan === "lifetime" ? "اشتراك مدى الحياة" : "اشتراك شهري مميز"}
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
