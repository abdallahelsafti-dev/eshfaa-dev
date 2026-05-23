import { createFileRoute, Link } from "@tanstack/react-router";
import { Handshake, ArrowLeft } from "lucide-react";
import { useT } from "@/i18n";
import PartnersBanner from "@/components/PartnersBanner";

export const Route = createFileRoute("/partners")({
  head: () => ({ meta: [
    { title: "Our Partners · Eshfaa" },
    { name: "description", content: "Eshfaa partners with leading Saudi healthcare providers — hospitals, clinics, pharmacies, and medical labs — to deliver comprehensive care for pilgrims." },
  ]}),
  component: PartnersPage,
});

function PartnersPage() {
  const { dict, locale } = useT();
  const t = dict.partners;
  const isRtl = locale === "ar" || locale === "ur";

  return (
    <div dir={isRtl ? "rtl" : "ltr"}>
      {/* Hero — soft gradient header */}
      <section className="relative overflow-hidden bg-gradient-to-br from-primary/5 via-background to-accent/5 border-b border-border/40">
        <div className="mx-auto max-w-4xl px-6 py-16 sm:py-20 text-center">
          <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary mb-5">
            <Handshake className="size-3.5" /> {t.homeTitle}
          </div>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight mb-4">
            {t.pageTitle}
          </h1>
          <p className="text-base sm:text-lg text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            {t.pageSubtitle}
          </p>
          <p className="text-sm text-muted-foreground/80 max-w-2xl mx-auto mt-5 leading-relaxed">
            {t.pageBody}
          </p>
        </div>
      </section>

      {/* Banner with links + WhatsApp CTA */}
      <PartnersBanner withLinks withCta hideTitle />

      {/* Back link */}
      <div className="text-center pb-12">
        <Link to="/" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground hover:underline">
          <ArrowLeft className={isRtl ? "size-4 rotate-180" : "size-4"} />
          {isRtl ? "العودة للصفحة الرئيسية" : "Back to home"}
        </Link>
      </div>
    </div>
  );
}
