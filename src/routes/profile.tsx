import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { useSession, updateUser } from "@/lib/auth-client";
import { toast } from "sonner";
import logo from "@/assets/eshfaa.png";
import { useT } from "@/i18n";

export const Route = createFileRoute("/profile")({
  head: () => ({ meta: [{ title: "My Profile · Eshfaa" }] }),
  component: ProfilePage,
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
}

const DEFAULT_PROFILE: HealthProfile = {
  registrationType: "self", age: "", gender: "", location: "",
  emergencyContact: "", conditions: [], diabetesType: "", mobility: "independent",
  medications: "", allergies: "",
};

function ProfilePage() {
  const { dict, dir } = useT();
  const t = dict.auth.register;
  const navigate = useNavigate();
  const { data: session, isPending } = useSession();
  const user = session?.user;

  const [displayName, setDisplayName] = useState("");
  const [profile, setProfile] = useState<HealthProfile>(DEFAULT_PROFILE);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [saving, setSaving] = useState(false);

  // Redirect to login if not signed in
  useEffect(() => {
    if (!isPending && !user) {
      void navigate({ to: "/login" });
    }
  }, [isPending, user, navigate]);

  // Pre-fill name from session
  useEffect(() => {
    if (user?.name) setDisplayName(user.name);
  }, [user?.name]);

  // Load existing profile
  useEffect(() => {
    if (!user) return;
    void (async () => {
      try {
        const res = await fetch("/api/profile");
        if (res.ok) {
          const data = await res.json() as Record<string, unknown> | null;
          if (data) {
            setProfile({
              registrationType: (data.registrationType as "self" | "family") ?? "self",
              age: data.age ? String(data.age) : "",
              gender: (data.gender as "male" | "female" | "") ?? "",
              location: (data.location as string) ?? "",
              emergencyContact: (data.emergencyContact as string) ?? "",
              conditions: data.healthConditions
                ? (JSON.parse(data.healthConditions as string) as Condition[])
                : [],
              diabetesType: (data.diabetesType as DiabetesType | "") ?? "",
              mobility: (data.mobilityStatus as Mobility) ?? "independent",
              medications: (data.medications as string) ?? "",
              allergies: (data.allergies as string) ?? "",
            });
          }
        }
      } catch { /* keep defaults */ }
      setLoadingProfile(false);
    })();
  }, [user]);

  function toggleCondition(c: Condition) {
    setProfile((p) => ({
      ...p,
      conditions: p.conditions.includes(c)
        ? p.conditions.filter((x) => x !== c)
        : [...p.conditions, c],
      diabetesType: c === "diabetes" && p.conditions.includes("diabetes") ? "" : p.diabetesType,
    }));
  }

  async function saveProfile() {
    setSaving(true);
    try {
      const [profileRes] = await Promise.all([
        fetch("/api/profile", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(profile),
        }),
        displayName.trim() && displayName.trim() !== user?.name
          ? updateUser({ name: displayName.trim() })
          : Promise.resolve(),
      ]);
      if (profileRes.ok) {
        toast.success(dict.auth.register.save + " ✓");
      } else {
        toast.error("Failed to save profile.");
      }
    } catch {
      toast.error("Network error.");
    }
    setSaving(false);
  }

  const conditionList: { key: Condition; label: string }[] = [
    { key: "healthy", label: t.healthy },
    { key: "diabetes", label: t.diabetes },
    { key: "hypertension", label: t.hypertension },
    { key: "respiratory", label: t.respiratory },
    { key: "kidney", label: t.kidney },
    { key: "pregnant", label: t.pregnant },
  ];

  if (isPending || loadingProfile) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="size-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const hasDiabetes = profile.conditions.includes("diabetes");

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-muted/30 to-background px-4 py-12" dir={dir}>
      <div className="mx-auto max-w-lg">
        <div className="text-center mb-8">
          <img src={logo} alt="Eshfaa" className="size-16 mx-auto mb-3 rounded-2xl shadow-sm" />
          <h1 className="text-2xl font-bold">{dict.nav.profile}</h1>
          <p className="text-sm text-muted-foreground mt-1">{t.profileSubtitle}</p>
        </div>

        <div className="bg-card rounded-3xl border border-border/60 p-6 shadow-sm space-y-6">

          {/* Display name */}
          <div className="space-y-1.5">
            <label className="text-sm font-medium">{t.fullName}</label>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder={t.namePlaceholder}
              className="w-full rounded-xl border border-border/70 bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
          </div>

          {/* Registration type */}
          <div className="space-y-2">
            <label className="text-sm font-medium">{t.profileTitle}</label>
            <div className="grid grid-cols-2 gap-2">
              {(["self", "family"] as const).map((v) => (
                <button key={v} type="button"
                  onClick={() => setProfile((p) => ({ ...p, registrationType: v }))}
                  className={`py-2.5 rounded-xl border text-sm font-medium transition-colors ${profile.registrationType === v ? "bg-primary text-primary-foreground border-primary" : "bg-background border-border/70 text-foreground/70 hover:bg-muted"}`}>
                  {v === "self" ? t.forMyself : t.forFamily}
                </button>
              ))}
            </div>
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
                  <button key={g} type="button"
                    onClick={() => setProfile((p) => ({ ...p, gender: g }))}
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
                    <button key={dt} type="button"
                      onClick={() => setProfile((p) => ({ ...p, diabetesType: dt }))}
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
                <button key={m} type="button"
                  onClick={() => setProfile((p) => ({ ...p, mobility: m }))}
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

          {/* Save */}
          <button type="button" onClick={() => void saveProfile()} disabled={saving}
            className="w-full py-3 rounded-full bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 disabled:opacity-50 transition-colors">
            {saving ? t.saving : t.save}
          </button>
        </div>
      </div>
    </div>
  );
}
