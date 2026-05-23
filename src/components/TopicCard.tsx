import { Link } from "@tanstack/react-router";
import { useT } from "@/i18n";
import type { Topic, TopicSlug } from "@/content/topics";
import {
  ArrowRight, ArrowLeft,
  Thermometer, Droplets, Pill, Activity,
  HeartPulse, Wind, PersonStanding,
  Footprints, ShieldCheck, Siren,
  type LucideProps,
} from "lucide-react";
import type { FC } from "react";

const accentMap = {
  blue:  { card: "from-blue-500/10 to-blue-300/5",   icon: "bg-blue-100/80 text-blue-600" },
  teal:  { card: "from-teal-500/15 to-teal-300/5",   icon: "bg-teal-100/80 text-teal-600" },
  green: { card: "from-emerald-500/15 to-emerald-300/5", icon: "bg-emerald-100/80 text-emerald-600" },
  warm:  { card: "from-orange-400/15 to-amber-300/5", icon: "bg-orange-100/80 text-orange-500" },
} as const;

const iconMap: Record<TopicSlug, FC<LucideProps>> = {
  "heat-safety":            Thermometer,
  "hydration":              Droplets,
  "medication-travel":      Pill,
  "diabetes":               Activity,
  "heart":                  HeartPulse,
  "respiratory":            Wind,
  "elderly-care":           PersonStanding,
  "foot-care":              Footprints,
  "infection-prevention":   ShieldCheck,
  "emergency-warning-signs": Siren,
};

function localizeNum(s: string, locale: string) {
  if (locale !== "ar" && locale !== "ur") return s;
  return s.replace(/\d/g, d => "٠١٢٣٤٥٦٧٨٩"[parseInt(d)]);
}

export default function TopicCard({ topic }: { topic: Topic }) {
  const { locale, dict, dir } = useT();
  const Arrow = dir === "rtl" ? ArrowLeft : ArrowRight;
  const Icon = iconMap[topic.slug];
  const accent = accentMap[topic.accent];

  return (
    <Link
      to="/library/$topicId"
      params={{ topicId: topic.slug }}
      className={`group relative overflow-hidden rounded-2xl border border-border/60 bg-gradient-to-br ${accent.card} p-6 hover:shadow-eshfaa transition-all hover:-translate-y-0.5`}
    >
      <div className="flex items-start justify-between mb-5">
        <div className={`inline-flex p-3 rounded-2xl ${accent.icon}`}>
          <Icon className="size-7" strokeWidth={1.75} />
        </div>
        <span className="text-xs font-mono text-primary/60 px-2 py-1 rounded-full bg-background/70">
          {localizeNum(topic.number, locale)} / {localizeNum("10", locale)}
        </span>
      </div>
      <h3 className="font-bold text-lg leading-snug mb-2 text-foreground">{topic.title[locale]}</h3>
      <p className="text-sm text-foreground/70 mb-4">{topic.summary[locale]}</p>
      <div className="flex items-center gap-1.5 text-sm font-semibold text-primary group-hover:gap-3 transition-all">
        {dict.cta.readMore} <Arrow className="size-4" />
      </div>
    </Link>
  );
}
