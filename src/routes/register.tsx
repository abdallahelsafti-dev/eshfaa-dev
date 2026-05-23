import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { signUp } from "@/lib/auth-client";
import { toast } from "sonner";
import logo from "@/assets/eshfaa.png";
import { useT } from "@/i18n";

export const Route = createFileRoute("/register")({
  head: () => ({ meta: [{ title: "Create Account · Eshfaa" }] }),
  component: RegisterPage,
});

type Condition = "healthy" | "diabetes" | "hypertension" | "respiratory" | "kidney" | "pregnant";
type Mobility = "independent" | "cane" | "wheelchair";
type DiabetesType = "type1" | "type2" | "insulin";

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
  healthInsurance: "none" | "national" | "private" | "travel" | "company" | "";
}

function RegisterPage() {
  const navigate = useNavigate();
  const { dict, dir } = useT();
  const t = dict.auth.register;

  // Step 1 state
  const [step, setStep] = useState<1 | 2>(1);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  // Step 2 state
  const [profile, setProfile] = useState<HealthProfile>({
    registrationType: "self", age: "", gender: "", location: "",
    emergencyContact: "", conditions: [], diabetesType: "", mobility: "independent",
    medications: "", allergies: "", healthInsurance: "",
  });
  const [saving, setSaving] = useState(false);

  async function handleStep1(e: React.FormEvent) {
    e.preventDefault();
    if (password.length < 8)        { toast.error("Password must be at least 8 characters."); return; }
    if (!/[a-z]/.test(password))    { toast.error("Password must contain a lowercase letter."); return; }
    if (!/[A-Z]/.test(password))    { toast.error("Password must contain an uppercase letter."); return; }
    if (!/[^a-zA-Z0-9]/.test(password)) { toast.error("Password must contain a special character (e.g. @#$!%)."); return; }
    setLoading(true);
    const result = await signUp.email({ name, email, password });
    setLoading(false);
    if (result.error) {
      toast.error(result.error.message ?? "Registration failed.");
    } else {
      toast.success("Account created! Welcome to Eshfaa.");
      setStep(2);
    }
  }

  function toggleCondition(c: Condition) {
    setProfile((p) => ({
      ...p,
      conditions: p.conditions.includes(c) ? p.conditions.filter((x) => x !== c) : [...p.conditions, c],
      diabetesType: c === "diabetes" && p.conditions.includes("diabetes") ? "" : p.diabetesType,
    }));
  }

  async function saveProfile() {
    setSaving(true);
    try {
      await fetch("/api/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(profile),
      });
    } catch { /* non-blocking */ }
    setSaving(false);
    void navigate({ to: "/" });
  }

  const conditionList: { key: Condition; label: string }[] = [
    { key: "healthy", label: t.healthy },
    { key: "diabetes", label: t.diabetes },
    { key: "hypertension", label: t.hypertension },
    { key: "respiratory", label: t.respiratory },
    { key: "kidney", label: t.kidney },
    { key: "pregnant", label: t.pregnant },
  ];

  if (step === 2) {
    const hasDiabetes = profile.conditions.includes("diabetes");
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-muted/30 to-background px-4 py-12" dir={dir}>
        <div className="w-full max-w-lg">
          <div className="text-center mb-6">
            <img src={logo} alt="Eshfaa" className="size-16 mx-auto mb-3 rounded-2xl shadow-sm" />
            <div className="text-xs text-muted-foreground font-mono mb-1">2 / 2</div>
            <h1 className="text-xl font-bold">{t.profileTitle}</h1>
            <p className="text-sm text-muted-foreground mt-1">{t.profileSubtitle}</p>
          </div>

          <div className="bg-card rounded-3xl border border-border/60 p-6 shadow-sm space-y-6">

            {/* Registration type */}
            <div className="grid grid-cols-2 gap-2">
              {(["self", "family"] as const).map((v) => (
                <button key={v} type="button" onClick={() => setProfile((p) => ({ ...p, registrationType: v }))}
                  className={`py-2.5 rounded-xl border text-sm font-medium transition-colors ${profile.registrationType === v ? "bg-primary text-primary-foreground border-primary" : "bg-background border-border/70 text-foreground/70 hover:bg-muted"}`}>
                  {v === "self" ? t.forMyself : t.forFamily}
                </button>
              ))}
            </div>

            {/* Age & Gender */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-sm font-medium">{t.age}</label>
                <input type="number" min="1" max="120" value={profile.age}
                  onChange={(e) => setProfile((p) => ({ ...p, age: e.target.value }))}
                  className="w-full rounded-xl border border-border/70 bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30" dir="ltr" />
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium">{t.gender}</label>
                <div className="flex gap-2">
                  {(["male", "female"] as const).map((g) => (
                    <button key={g} type="button" onClick={() => setProfile((p) => ({ ...p, gender: g }))}
                      className={`flex-1 py-2 rounded-xl border text-sm font-medium transition-colors ${profile.gender === g ? "bg-primary text-primary-foreground border-primary" : "bg-background border-border/70 text-foreground/70 hover:bg-muted"}`}>
                      {g === "male" ? t.male : t.female}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Location */}
            <div className="space-y-1.5">
              <label className="text-sm font-medium">{t.location}</label>
              <input type="text" value={profile.location} placeholder={t.locationPlaceholder}
                onChange={(e) => setProfile((p) => ({ ...p, location: e.target.value }))}
                className="w-full rounded-xl border border-border/70 bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30" />
            </div>

            {/* Emergency contact */}
            <div className="space-y-1.5">
              <label className="text-sm font-medium">{t.emergencyContact}</label>
              <input type="tel" value={profile.emergencyContact} placeholder={t.emergencyPlaceholder}
                onChange={(e) => setProfile((p) => ({ ...p, emergencyContact: e.target.value }))}
                className="w-full rounded-xl border border-border/70 bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30" dir="ltr" />
            </div>

            {/* Health conditions */}
            <div className="space-y-2">
              <label className="text-sm font-medium">{t.conditions}</label>
              <div className="grid grid-cols-2 gap-2">
                {conditionList.map(({ key, label }) => (
                  <button key={key} type="button" onClick={() => toggleCondition(key)}
                    className={`text-start px-3 py-2.5 rounded-xl border text-sm transition-colors ${profile.conditions.includes(key) ? "bg-primary/10 border-primary text-primary font-medium" : "bg-background border-border/70 text-foreground/70 hover:bg-muted"}`}>
                    {label}
                  </button>
                ))}
              </div>
              {hasDiabetes && (
                <div className="mt-2 space-y-1.5 ps-1">
                  <label className="text-xs text-muted-foreground font-medium">{t.diabetesType}</label>
                  <div className="flex gap-2 flex-wrap">
                    {(["type1", "type2", "insulin"] as DiabetesType[]).map((dt) => (
                      <button key={dt} type="button" onClick={() => setProfile((p) => ({ ...p, diabetesType: dt }))}
                        className={`px-3 py-1.5 rounded-full border text-xs font-medium transition-colors ${profile.diabetesType === dt ? "bg-primary text-primary-foreground border-primary" : "bg-background border-border/70 text-foreground/70 hover:bg-muted"}`}>
                        {dt === "type1" ? t.type1 : dt === "type2" ? t.type2 : t.onInsulin}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Mobility */}
            <div className="space-y-2">
              <label className="text-sm font-medium">{t.mobility}</label>
              <div className="grid grid-cols-3 gap-2">
                {(["independent", "cane", "wheelchair"] as Mobility[]).map((m) => (
                  <button key={m} type="button" onClick={() => setProfile((p) => ({ ...p, mobility: m }))}
                    className={`py-2.5 rounded-xl border text-xs font-medium transition-colors ${profile.mobility === m ? "bg-primary text-primary-foreground border-primary" : "bg-background border-border/70 text-foreground/70 hover:bg-muted"}`}>
                    {m === "independent" ? t.independent : m === "cane" ? t.cane : t.wheelchair}
                  </button>
                ))}
              </div>
            </div>

            {/* Medications */}
            <div className="space-y-1.5">
              <label className="text-sm font-medium">{t.medications}</label>
              <textarea rows={2} value={profile.medications} placeholder={t.medicationsPlaceholder}
                onChange={(e) => setProfile((p) => ({ ...p, medications: e.target.value }))}
                className="w-full rounded-xl border border-border/70 bg-background px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary/30" />
            </div>

            {/* Allergies */}
            <div className="space-y-1.5">
              <label className="text-sm font-medium">{t.allergies}</label>
              <input type="text" value={profile.allergies} placeholder={t.allergiesPlaceholder}
                onChange={(e) => setProfile((p) => ({ ...p, allergies: e.target.value }))}
                className="w-full rounded-xl border border-border/70 bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30" />
            </div>

            {/* Health Insurance */}
            <div className="space-y-1.5">
              <label className="text-sm font-medium">{t.insurance}</label>
              <div className="grid grid-cols-2 gap-2">
                {(["none","national","private","travel","company"] as const).map((val) => {
                  const labels: Record<string, string> = { none: t.insuranceNone, national: t.insuranceNational, private: t.insurancePrivate, travel: t.insuranceTravel, company: t.insuranceCompany };
                  return (
                    <button key={val} type="button"
                      onClick={() => setProfile((p) => ({ ...p, healthInsurance: val }))}
                      className={`rounded-xl border px-3 py-2 text-sm text-start transition-colors ${
                        profile.healthInsurance === val
                          ? "border-primary bg-primary/10 text-primary font-semibold"
                          : "border-border/60 bg-background hover:bg-muted"
                      }`}>
                      {labels[val]}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-3 pt-1">
              <button type="button" onClick={() => void navigate({ to: "/" })}
                className="flex-1 py-2.5 rounded-full border border-border/70 text-sm font-medium text-muted-foreground hover:bg-muted transition-colors">
                {t.skip}
              </button>
              <button type="button" onClick={() => void saveProfile()} disabled={saving}
                className="flex-[2] py-2.5 rounded-full bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 disabled:opacity-50 transition-colors">
                {saving ? t.saving : t.save}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-muted/30 to-background px-4 py-12" dir={dir}>
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <img src={logo} alt="Eshfaa" className="size-20 mx-auto mb-4 rounded-2xl shadow-sm" />
          <h1 className="text-2xl font-bold tracking-tight">{t.title}</h1>
          <p className="text-sm text-muted-foreground mt-1">{t.subtitle}</p>
        </div>

        <div className="bg-card rounded-3xl border border-border/60 p-8 shadow-sm">
          <form onSubmit={handleStep1} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="name" className="text-sm font-medium">{t.fullName}</label>
              <input id="name" type="text" required autoComplete="name" value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-xl border border-border/70 bg-background px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 transition-shadow"
                placeholder={t.namePlaceholder} />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="email" className="text-sm font-medium">{dict.auth.signIn.email}</label>
              <input id="email" type="email" required autoComplete="email" value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-border/70 bg-background px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 transition-shadow"
                placeholder="you@example.com" dir="ltr" />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="password" className="text-sm font-medium">{dict.auth.signIn.password}</label>
              <input id="password" type="password" required autoComplete="new-password" value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-border/70 bg-background px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 transition-shadow"
                placeholder="••••••••" dir="ltr" />
              {password.length > 0 && (
                <ul className="mt-1.5 space-y-0.5 text-xs" dir="ltr">
                  {([
                    [password.length >= 8,        "At least 8 characters"],
                    [/[a-z]/.test(password),       "Lowercase letter (a–z)"],
                    [/[A-Z]/.test(password),       "Uppercase letter (A–Z)"],
                    [/[^a-zA-Z0-9]/.test(password),"Special character (@#$!%…)"],
                  ] as [boolean, string][]).map(([ok, label]) => (
                    <li key={label} className={`flex items-center gap-1.5 ${ok ? "text-green-600 dark:text-green-400" : "text-muted-foreground"}`}>
                      <span>{ok ? "✓" : "○"}</span> {label}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <button type="submit" disabled={loading}
              className="w-full rounded-full bg-primary text-primary-foreground py-3 text-sm font-semibold hover:bg-primary/90 disabled:opacity-50 transition-colors mt-2">
              {loading ? t.submitting : t.submit}
            </button>
          </form>

          <p className="text-center text-xs text-muted-foreground mt-6">
            {t.haveAccount}{" "}
            <Link to="/login" className="text-primary font-medium hover:underline">{t.signInLink}</Link>
          </p>
        </div>
      </div>
    </div>
  );
}


