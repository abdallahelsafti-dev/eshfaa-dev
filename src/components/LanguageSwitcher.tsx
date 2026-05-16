import { useT, LOCALES, LOCALE_META, type Locale } from "@/i18n";
import { Globe } from "lucide-react";
import { useEffect, useRef, useState } from "react";

export default function LanguageSwitcher() {
  const { locale, setLocale } = useT();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-1.5 px-3 py-2 rounded-lg hover:bg-muted text-sm font-medium border border-border/60"
        aria-label="Language"
      >
        <Globe className="size-4 text-accent" />
        <span>{LOCALE_META[locale].native}</span>
      </button>
      {open && (
        <div className="absolute end-0 mt-2 w-48 rounded-xl border border-border bg-popover shadow-eshfaa overflow-hidden z-50">
          {LOCALES.map((l) => (
            <button
              key={l}
              onClick={() => { setLocale(l as Locale); setOpen(false); }}
              className={`w-full text-start px-4 py-2.5 text-sm hover:bg-muted flex items-center justify-between ${l === locale ? "bg-muted font-semibold text-primary" : ""}`}
            >
              <span>{LOCALE_META[l].native}</span>
              <span className="text-xs text-muted-foreground">{LOCALE_META[l].label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
