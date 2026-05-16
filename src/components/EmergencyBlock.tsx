import { Phone } from "lucide-react";
import { useT } from "@/i18n";

export default function EmergencyBlock() {
  const { dict } = useT();
  const numbers = [
    { num: "937", label: dict.emergency.saudi, color: "from-primary to-accent" },
    { num: "997", label: dict.emergency.redCrescent, color: "from-destructive to-orange-500" },
    { num: "911", label: dict.emergency.unified, color: "from-accent to-secondary" },
  ];
  return (
    <section className="rounded-3xl border border-border/60 bg-card p-6 sm:p-8 shadow-eshfaa">
      <div className="mb-5">
        <h3 className="font-bold text-xl mb-1">{dict.emergency.title}</h3>
        <p className="text-sm text-muted-foreground">{dict.emergency.subtitle}</p>
      </div>
      <div className="grid sm:grid-cols-3 gap-3">
        {numbers.map((n) => (
          <a
            key={n.num}
            href={`tel:${n.num}`}
            className={`group flex items-center gap-3 rounded-2xl bg-gradient-to-br ${n.color} text-white p-4 hover:scale-[1.02] transition-transform`}
          >
            <Phone className="size-6 shrink-0" />
            <div className="flex-1">
              <div className="text-2xl font-bold tabular-nums">{n.num}</div>
              <div className="text-xs opacity-90">{n.label}</div>
            </div>
          </a>
        ))}
      </div>
    </section>
  );
}
