import { useT } from "@/i18n";

/**
 * Partner logos displayed as a continuous horizontal marquee.
 * All logos are normalized into uniform white tiles so brand
 * inconsistencies (different aspect ratios, dark logos on dark themes,
 * tiny vs large source images) never make the row look ragged.
 *
 *  <PartnersBanner />                          — homepage (no links, no CTA)
 *  <PartnersBanner withLinks withCta />        — full /partners page version
 *  <PartnersBanner hideTitle withLinks />      — banner-only embed
 */

interface Partner {
  name: string;       // English / Latin display name (alt text fallback)
  nameAr?: string;    // Arabic display name (used in RTL locales)
  logo: string;       // path under /public
  url?: string;       // partner website (omit if unknown — logo stays unlinked)
}

// Alphabetical order — easier to maintain, signals impartiality.
const PARTNERS: Partner[] = [
  { name: "Almashfa Health Center",  nameAr: "مركز المشفى الطبي",
    logo: "/partners/almashfa-health-center.jpeg", url: "https://almashfa.com.sa" },
  { name: "Al-Farabi Medical Labs",  nameAr: "مختبرات الفارابي الطبية",
    logo: "/partners/alfarabi-labs.png",           url: "https://alfarabilabs.com" },
  { name: "Al-Saggaf Eye Center",    nameAr: "السقاف لطب العيون",
    logo: "/partners/alsaggaf-eye.webp",           url: "https://saggafeye.com" },
  { name: "Andalusia Hospitals",     nameAr: "مستشفيات الأندلسية",
    logo: "/partners/andalusia-hospitals.png",     url: "https://andalusiaksa.com" },
  { name: "Doha Medical Clinics",    nameAr: "مجمع الدوحة الطبي",
    logo: "/partners/doha-medical-clinics.jpeg",   url: "https://dohaclinics.sa" },
  { name: "IV One Health",           nameAr: "آي في وان",
    logo: "/partners/iv-one.jpeg",                 url: "https://ivonehealth.com" },
  { name: "Makkah Park Clinics",     nameAr: "مجمع عيادات حديقة مكة",
    logo: "/partners/makkah-park-clinics.png",     url: "https://www.makkahparkclinics.sa" },
  { name: "Mobader Medical Care",    nameAr: "مبادر للرعاية الطبية",
    logo: "/partners/mobader-medical.jpg",         url: "https://mobader.sa" },
  { name: "Nahdi",                   nameAr: "النهدي",
    logo: "/partners/nahdi.png",                   url: "https://nahdi.sa" },
  { name: "Sajaya Medical Care",     nameAr: "سجايا للرعاية الطبية",
    logo: "/partners/sajaya.jpeg",                 url: "https://sajaya.sa" },
  { name: "Saudi German Hospital",   nameAr: "المستشفى السعودي الألماني",
    logo: "/partners/saudi-german-hospital.jpeg",  url: "https://saudigermanhealth.com" },
  { name: "Tibyana Medical Labs",    nameAr: "مختبرات تبيانا الطبية",
    logo: "/partners/tibyana.png",                 url: "https://www.facebook.com/TibyanaLabs" },
];

interface Props {
  /** Wrap each tile in `<a>` to the partner site (if url known). */
  withLinks?: boolean;
  /** Show the WhatsApp partnership CTA below the marquee. */
  withCta?: boolean;
  /** Hide the section title (use when this is the only content on a dedicated page). */
  hideTitle?: boolean;
}

export default function PartnersBanner({ withLinks = false, withCta = false, hideTitle = false }: Props) {
  const { dict, locale } = useT();
  const t = dict.partners;
  const isRtl = locale === "ar" || locale === "ur";

  // Duplicate the list so the marquee loops seamlessly.
  const looped = [...PARTNERS, ...PARTNERS];

  return (
    <section className="mx-auto max-w-7xl px-6 py-12" dir={isRtl ? "rtl" : "ltr"}>
      {!hideTitle && (
        <div className="text-center mb-8">
          <h2 className="text-2xl sm:text-3xl font-bold mb-2">{t.homeTitle}</h2>
          <p className="text-sm text-muted-foreground">{t.homeSubtitle}</p>
        </div>
      )}

      {/* Marquee track. Forced into LTR layout regardless of page locale so:
            - tile 1 is always at the leftmost visible edge from frame 0 (no blank wait)
            - animation direction is consistent: content slides right→left (logos
              enter from the right, exit to the left — natural for both LTR & RTL).
          Per-tile mr-6 (not flex `gap`) means translateX(-50%) is pixel-perfect. */}
      <div className="relative overflow-hidden" dir="ltr">
        <div className="flex w-max eshfaa-marquee">
          {looped.map((p, i) => {
            const displayName = isRtl && p.nameAr ? p.nameAr : p.name;
            const tile = (
              <div className="w-44 h-24 bg-white rounded-2xl shadow-sm border border-slate-200 flex items-center justify-center p-4 transition-transform hover:scale-105 hover:shadow-md">
                <img
                  src={p.logo}
                  alt={displayName}
                  // Eager + high priority + sync decode → logos are painted with the
                  // first frame of the marquee instead of fading in over the first
                  // few seconds while the network catches up.
                  loading="eager"
                  fetchPriority="high"
                  decoding="async"
                  className="max-h-full max-w-full object-contain"
                  onError={(e) => { e.currentTarget.style.opacity = "0.3"; }}
                />
              </div>
            );
            const wrapClass = "shrink-0 mr-6";
            if (withLinks && p.url) {
              return (
                <a
                  key={`${p.name}-${i}`}
                  href={p.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={`${displayName} — ${t.visitWebsite}`}
                  aria-label={displayName}
                  className={wrapClass}>
                  {tile}
                </a>
              );
            }
            return (
              <div key={`${p.name}-${i}`} title={displayName} aria-label={displayName} className={wrapClass}>
                {tile}
              </div>
            );
          })}
        </div>
      </div>

      {withCta && (
        <div className="text-center mt-12">
          <p className="text-sm text-muted-foreground mb-4">{t.ctaHint}</p>
          <a
            href="https://wa.me/966537445169"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-full bg-eshfaa-gradient text-white px-6 py-3 font-semibold shadow-eshfaa-glow hover:scale-105 transition-transform">
            <svg viewBox="0 0 24 24" className="size-5 fill-current">
              <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413z"/>
            </svg>
            {t.ctaButton}
          </a>
        </div>
      )}
    </section>
  );
}
