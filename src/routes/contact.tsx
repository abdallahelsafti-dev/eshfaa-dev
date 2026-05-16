import { createFileRoute } from "@tanstack/react-router";
import { useT } from "@/i18n";
import EmergencyBlock from "@/components/EmergencyBlock";
import { MessageCircle, Mail, Phone, AlertTriangle } from "lucide-react";
import nosok from "@/assets/nosok.png";

export const Route = createFileRoute("/contact")({
  head: () => ({ meta: [
    { title: "Contact · Eshfaa" },
    { name: "description", content: "Reach the Eshfaa medical concierge team — WhatsApp, phone, and email, 24/7 in 6 languages." },
  ]}),
  component: ContactPage,
});

function ContactPage() {
  const { dict } = useT();
  return (
    <div className="mx-auto max-w-4xl px-6 py-16">
      <header className="text-center mb-12">
        <h1 className="text-4xl sm:text-5xl font-bold mb-3">{dict.contact.title}</h1>
        <p className="text-lg text-muted-foreground">{dict.contact.subtitle}</p>
      </header>
      {/* ── Noosok Contact Banner ────────────────────────────────────────── */}
      <div className="mb-10 rounded-3xl border border-amber-400/40 bg-amber-50/60 dark:bg-amber-950/20 p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4 mb-6">
          <a href="https://app.noosok.com/" target="_blank" rel="noreferrer" className="shrink-0">
            <img src={nosok} alt="Noosok" className="h-16 w-auto object-contain hover:opacity-80 transition-opacity" />
          </a>
          <div>
            <h2 className="text-xl font-bold">تواصل مع فريق نسك</h2>
            <p className="text-sm text-muted-foreground mt-0.5">Contact Noosok Team · <a href="https://app.noosok.com/" target="_blank" rel="noreferrer" className="underline hover:text-foreground">app.noosok.com</a></p>
          </div>
        </div>
        <div className="grid sm:grid-cols-3 gap-3">
          {/* Emergency */}
          <a
            href="tel:+966545365603"
            className="flex items-start gap-3 rounded-2xl border border-red-400/40 bg-red-50 dark:bg-red-950/30 p-4 hover:shadow-md transition-shadow"
          >
            <div className="size-10 rounded-xl bg-red-500/15 text-red-600 dark:text-red-400 flex items-center justify-center shrink-0">
              <AlertTriangle className="size-5" />
            </div>
            <div>
              <div className="font-bold text-sm text-red-700 dark:text-red-400">Emergency (Hajj &amp; Umrah)</div>
              <div className="text-sm font-medium mt-0.5" dir="ltr">+966 54 536 5603</div>
            </div>
          </a>
          {/* Regular 1 */}
          <a
            href="tel:+96650900567"
            className="flex items-start gap-3 rounded-2xl border border-border/60 bg-card p-4 hover:shadow-eshfaa transition-shadow"
          >
            <div className="size-10 rounded-xl bg-amber-400/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
              <Phone className="size-5" />
            </div>
            <div>
              <div className="font-bold text-sm">Noosok — General</div>
              <div className="text-sm text-muted-foreground mt-0.5" dir="ltr">+966 50 900 5670</div>
            </div>
          </a>
          {/* Regular 2 */}
          <a
            href="tel:+96640360770"
            className="flex items-start gap-3 rounded-2xl border border-border/60 bg-card p-4 hover:shadow-eshfaa transition-shadow"
          >
            <div className="size-10 rounded-xl bg-amber-400/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
              <Phone className="size-5" />
            </div>
            <div>
              <div className="font-bold text-sm">Noosok — Support</div>
              <div className="text-sm text-muted-foreground mt-0.5" dir="ltr">+966 40 360 770</div>
            </div>
          </a>
        </div>
      </div>

      {/* ── Eshfaa Contact Cards ─────────────────────────────────────────── */}
      <div className="grid sm:grid-cols-3 gap-4 mb-12">
        <a href="https://wa.me/966537445169" className="rounded-2xl border border-border/60 bg-card p-6 hover:shadow-eshfaa transition-shadow text-center">
          <div className="size-12 rounded-xl bg-[#25D366]/10 text-[#25D366] mx-auto mb-3 flex items-center justify-center"><MessageCircle className="size-5" /></div>
          <div className="font-bold mb-1">WhatsApp</div>
          <div className="text-sm text-muted-foreground" dir="ltr">+966 53 744 5169</div>
        </a>
        <a href="tel:+966537445169" className="rounded-2xl border border-border/60 bg-card p-6 hover:shadow-eshfaa transition-shadow text-center">
          <div className="size-12 rounded-xl bg-eshfaa-gradient text-white mx-auto mb-3 flex items-center justify-center"><Phone className="size-5" /></div>
          <div className="font-bold mb-1">Phone</div>
          <div className="text-sm text-muted-foreground" dir="ltr">+966 53 744 5169</div>
        </a>
        <a href="mailto:care@eshfaa.health" className="rounded-2xl border border-border/60 bg-card p-6 hover:shadow-eshfaa transition-shadow text-center">
          <div className="size-12 rounded-xl bg-accent/10 text-accent mx-auto mb-3 flex items-center justify-center"><Mail className="size-5" /></div>
          <div className="font-bold mb-1">Email</div>
          <div className="text-sm text-muted-foreground">care@eshfaa.health</div>
        </a>
      </div>
      <EmergencyBlock />
    </div>
  );
}
