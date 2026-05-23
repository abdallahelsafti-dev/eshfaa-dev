import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useT } from "@/i18n";
import { getTopic } from "@/content/topics";
import EmergencyBlock from "@/components/EmergencyBlock";
import { AlertTriangle, CheckCircle2, Lightbulb, BookOpen, Stethoscope, ArrowLeft } from "lucide-react";

export const Route = createFileRoute("/library/$topicId")({
  loader: ({ params }) => {
    const topic = getTopic(params.topicId);
    if (!topic) throw notFound();
    return { topic };
  },
  notFoundComponent: () => (
    <div className="mx-auto max-w-2xl px-6 py-24 text-center">
      <h1 className="text-3xl font-bold">Topic not found</h1>
      <Link to="/library" className="mt-4 inline-block text-primary underline">Back to library</Link>
    </div>
  ),
  component: TopicPage,
});

function TopicPage() {
  const { topic } = Route.useLoaderData();
  const { dict, locale } = useT();
  const long = (topic.long[locale] ?? topic.long.en ?? topic.long.ar) as import("@/content/topics").TopicLong;

  return (
    <article className="mx-auto max-w-4xl px-6 py-12">
      <Link to="/library" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground mb-6">
        <ArrowLeft className="size-4" /> {dict.nav.library}
      </Link>

      {/* Hero */}
      <header className="rounded-3xl bg-eshfaa-gradient text-white p-8 sm:p-12 mb-8 shadow-eshfaa-glow">
        <div className="flex items-center gap-3 mb-4">
          <span className="text-5xl">{topic.icon}</span>
          <span className="text-xs font-mono px-2 py-1 rounded-full bg-white/20">
            {(locale === "ar" || locale === "ur")
              ? `${topic.number.replace(/\d/g, d => "٠١٢٣٤٥٦٧٨٩"[parseInt(d)])} / ${"10".replace(/\d/g, d => "٠١٢٣٤٥٦٧٨٩"[parseInt(d)])}`
              : `${topic.number} / 10`}
          </span>
        </div>
        <h1 className="text-3xl sm:text-5xl font-extrabold leading-tight mb-3">{topic.title[locale]}</h1>
        <p className="text-lg text-white/90">{topic.summary[locale]}</p>
      </header>

      <p className="text-lg leading-relaxed text-foreground/85 mb-10">{long.intro}</p>

      {/* Key points */}
      <Section icon={<CheckCircle2 className="size-5" />} title={dict.topic.keyPoints} tone="primary">
        <ul className="space-y-2.5">
          {long.keyPoints.map((k, i) => (
            <li key={i} className="flex gap-3">
              <span className="size-6 shrink-0 rounded-full bg-primary/10 text-primary text-xs font-bold flex items-center justify-center mt-0.5">{i + 1}</span>
              <span>{k}</span>
            </li>
          ))}
        </ul>
      </Section>

      {/* Tips */}
      <Section icon={<Lightbulb className="size-5" />} title={dict.topic.tips} tone="accent">
        <ul className="space-y-2 list-disc ps-6 marker:text-accent">
          {long.tips.map((t, i) => <li key={i}>{t}</li>)}
        </ul>
      </Section>

      {/* Red flags */}
      <section className="my-8 rounded-2xl border-2 border-destructive/30 bg-destructive/5 p-6">
        <div className="flex items-center gap-2 mb-3 text-destructive">
          <AlertTriangle className="size-5" />
          <h2 className="font-bold text-lg">{dict.topic.redFlags}</h2>
        </div>
        <ul className="space-y-2 list-disc ps-6 marker:text-destructive">
          {long.redFlags.map((r, i) => <li key={i} className="text-foreground/85">{r}</li>)}
        </ul>
      </section>

      {/* Closing */}
      <p className="text-center italic text-lg text-primary/80 my-10 font-medium">۞ {long.closing} ۞</p>

      {/* Sources */}
      <Section icon={<BookOpen className="size-5" />} title={dict.topic.sources} tone="muted">
        <div className="flex flex-wrap gap-2">
          {topic.sources.map((s: string) => (
            <span key={s} className="text-xs px-3 py-1.5 rounded-full bg-muted border border-border">{s}</span>
          ))}
        </div>
      </Section>

      {/* Ask AI */}
      <Link to="/assistant" className="my-10 group flex items-center justify-between gap-4 rounded-2xl bg-eshfaa-gradient text-white p-6 shadow-eshfaa hover:shadow-eshfaa-glow transition-shadow">
        <div className="flex items-center gap-3">
          <Stethoscope className="size-6" />
          <span className="font-semibold">{dict.topic.askAi}</span>
        </div>
        <span className="text-xl">→</span>
      </Link>

      <EmergencyBlock />
    </article>
  );
}

function Section({ icon, title, tone, children }: { icon: React.ReactNode; title: string; tone: "primary" | "accent" | "muted"; children: React.ReactNode }) {
  const toneCls = { primary: "text-primary", accent: "text-accent", muted: "text-muted-foreground" }[tone];
  return (
    <section className="my-8">
      <div className={`flex items-center gap-2 mb-3 ${toneCls}`}>
        {icon}<h2 className="font-bold text-lg text-foreground">{title}</h2>
      </div>
      <div className="text-foreground/85">{children}</div>
    </section>
  );
}
