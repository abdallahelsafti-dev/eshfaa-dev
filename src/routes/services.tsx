import { createFileRoute } from "@tanstack/react-router";
import { useT } from "@/i18n";
import { Heart, Stethoscope, Users, Plane, ShieldCheck, Sparkles } from "lucide-react";
import EmergencyBlock from "@/components/EmergencyBlock";

const ICONS = [Heart, Stethoscope, Users, Plane, ShieldCheck, Sparkles];

export const Route = createFileRoute("/services")({
  head: () => ({ meta: [
    { title: "Medical Services · Eshfaa" },
    { name: "description", content: "Hotel-based care, smart medical coordination, elderly companions, travel medicine, and 24/7 telemedicine in 6 languages." },
  ]}),
  component: ServicesPage,
});

function ServicesPage() {
  const { dict } = useT();
  return (
    <div className="mx-auto max-w-7xl px-6 py-16">
      <header className="max-w-2xl mb-12">
        <h1 className="text-4xl sm:text-5xl font-bold mb-3">{dict.services.title}</h1>
        <p className="text-muted-foreground text-lg">{dict.services.subtitle}</p>
      </header>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {dict.services.items.map((s, i) => {
          const Icon = ICONS[i % ICONS.length];
          return (
            <div key={i} className="rounded-2xl border border-border/60 bg-card p-6 hover:shadow-eshfaa transition-shadow">
              <div className="size-12 rounded-xl bg-eshfaa-gradient text-white flex items-center justify-center mb-4">
                <Icon className="size-5" />
              </div>
              <h3 className="font-bold text-lg mb-2">{s.title}</h3>
              <p className="text-sm text-muted-foreground">{s.desc}</p>
            </div>
          );
        })}
      </div>
      <div className="mt-16"><EmergencyBlock /></div>
    </div>
  );
}
