import { createFileRoute, Link } from "@tanstack/react-router";
import { useT } from "@/i18n";
import { TOPICS } from "@/content/topics";
import TopicCard from "@/components/TopicCard";
import EmergencyBlock from "@/components/EmergencyBlock";
import PartnersBanner from "@/components/PartnersBanner";
import hero from "@/assets/hero-pilgrims.jpg";
import logo from "@/assets/eshfaa.png";
import { Sparkles, ShieldCheck, Heart, Stethoscope, Plane, Users } from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Eshfaa · Your Healthcare Companion for Hajj & Umrah" },
      { name: "description", content: "Premium multilingual pilgrim healthcare: 10 illustrated topics, AI Health Assistant, and Eshfaa medical concierge." },
    ],
  }),
  component: Index,
});

function Index() {
  const { dict, locale } = useT();
  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-eshfaa-gradient opacity-95" />
        <img src={hero} alt="" className="absolute inset-0 w-full h-full object-cover mix-blend-overlay opacity-40" />
        <div className="relative mx-auto max-w-7xl px-6 py-20 sm:py-28 grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 text-white">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/15 backdrop-blur px-3 py-1.5 text-xs font-medium mb-5 border border-white/25">
              <Sparkles className="size-3.5" /> {dict.home.heroEyebrow}
            </div>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.1] mb-5">
              {dict.home.heroTitle}
            </h1>
            <p className="text-lg sm:text-xl text-white/90 max-w-2xl mb-8 leading-relaxed">
              {dict.home.heroSubtitle}
            </p>
            <div className="flex flex-wrap gap-3">
              <Link to="/assistant" className="inline-flex items-center gap-2 rounded-full bg-white text-primary px-6 py-3.5 font-semibold shadow-eshfaa-glow hover:scale-105 transition-transform">
                <Stethoscope className="size-4" /> {dict.cta.askAssistant}
              </Link>
              <Link to="/library" className="inline-flex items-center gap-2 rounded-full bg-white/15 backdrop-blur border border-white/30 text-white px-6 py-3.5 font-semibold hover:bg-white/25">
                {dict.cta.explore}
              </Link>
            </div>
            <div className="mt-8 flex items-center gap-2 text-xs text-white/80">
              <ShieldCheck className="size-4" /> {dict.home.trustLine}
            </div>
          </div>
          <div className="lg:col-span-5 hidden lg:flex justify-center">
            <div className="relative size-80 rounded-full bg-white/10 backdrop-blur-xl border border-white/30 flex items-center justify-center shadow-eshfaa-glow">
              <img src={logo} alt="Eshfaa" className="size-56 object-contain drop-shadow-2xl" />
            </div>
          </div>
        </div>
      </section>

      {/* Topics */}
      <section className="mx-auto max-w-7xl px-6 py-20">
        <div className="max-w-2xl mb-10">
          <h2 className="text-3xl sm:text-4xl font-bold mb-3">{dict.home.topicsTitle}</h2>
          <p className="text-muted-foreground">{dict.home.topicsSubtitle}</p>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {TOPICS.map((t) => <TopicCard key={t.slug} topic={t} />)}
        </div>
      </section>

      {/* AI assistant CTA */}
      <section className="mx-auto max-w-7xl px-6 pb-20">
        <div className="relative overflow-hidden rounded-3xl bg-eshfaa-gradient p-8 sm:p-14 text-white shadow-eshfaa-glow">
          <div className="absolute -top-20 -end-20 size-72 rounded-full bg-white/10 blur-3xl" />
          <div className="relative grid lg:grid-cols-2 gap-8 items-center">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full bg-white/20 px-3 py-1 text-xs mb-4"><Sparkles className="size-3.5" /> AI</div>
              <h2 className="text-3xl sm:text-4xl font-bold mb-4">{dict.home.aiTitle}</h2>
              <p className="text-white/90 mb-6 text-lg leading-relaxed">{dict.home.aiSubtitle}</p>
              <Link to="/assistant" className="inline-flex items-center gap-2 rounded-full bg-white text-primary px-6 py-3 font-semibold">
                {dict.cta.askAssistant}
              </Link>
            </div>
            <div className="rounded-2xl bg-white/10 backdrop-blur border border-white/20 p-6 text-sm space-y-3">
              {dict.assistant.suggestions.slice(0, 3).map((s) => (
                <div key={s} className="rounded-xl bg-white/15 p-3">{s}</div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Partners banner — no CTA on homepage */}
      <PartnersBanner />

      {/* Services teaser */}
      <section className="mx-auto max-w-7xl px-6 pb-20">
        <div className="max-w-2xl mb-10">
          <h2 className="text-3xl sm:text-4xl font-bold mb-3">{dict.home.servicesTitle}</h2>
          <p className="text-muted-foreground">{dict.home.servicesSubtitle}</p>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {dict.services.items.slice(0, 6).map((s, i) => (
            <div key={i} className="rounded-2xl border border-border/60 bg-card p-6 hover:shadow-eshfaa transition-shadow">
              <div className="size-11 rounded-xl bg-eshfaa-gradient text-white flex items-center justify-center mb-4">
                {[<Heart key="0" className="size-5" />, <Stethoscope key="1" className="size-5" />, <Users key="2" className="size-5" />, <Plane key="3" className="size-5" />, <ShieldCheck key="4" className="size-5" />, <Sparkles key="5" className="size-5" />][i]}
              </div>
              <h3 className="font-bold mb-1.5">{s.title}</h3>
              <p className="text-sm text-muted-foreground">{s.desc}</p>
            </div>
          ))}
        </div>
        <div className="mt-8"><Link to="/services" className="text-sm font-semibold text-primary hover:underline">{dict.cta.readMore} →</Link></div>
      </section>

      {/* Emergency */}
      <section className="mx-auto max-w-7xl px-6 pb-20">
        <EmergencyBlock />
      </section>
      <span className="hidden">{locale}</span>
    </div>
  );
}
