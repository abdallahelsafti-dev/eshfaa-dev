import { Link } from "@tanstack/react-router";
import { useT } from "@/i18n";
import logo from "@/assets/eshfaa.png";
import nosok from "@/assets/nosok.png";

export default function Footer() {
  const { dict } = useT();
  return (
    <footer className="mt-24 border-t border-border/60 bg-soft-gradient">
      <div className="mx-auto max-w-7xl px-6 py-12 grid gap-8 md:grid-cols-4">
        <div className="md:col-span-2">
          <div className="flex items-center gap-3 mb-3">
            <img src={logo} alt="Eshfaa" className="h-16 w-16 object-contain" />
            <div>
              <div className="font-bold text-lg text-eshfaa-gradient">{dict.brand.name}</div>
              <div className="text-xs text-muted-foreground">{dict.brand.tagline}</div>
            </div>
            <div className="w-px h-10 bg-border/60 mx-1" />
            <a href="https://app.noosok.com/" target="_blank" rel="noreferrer">
              <img src={nosok} alt="Nosok" className="h-28 w-auto object-contain opacity-90 hover:opacity-100 transition-opacity" />
            </a>
          </div>
          <p className="text-sm text-muted-foreground max-w-md">{dict.about.body}</p>
        </div>
        <div>
          <h4 className="font-semibold text-sm mb-3">{dict.nav.library}</h4>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li><Link to="/library" className="hover:text-foreground">{dict.nav.library}</Link></li>
            <li><Link to="/assistant" className="hover:text-foreground">{dict.nav.assistant}</Link></li>
            <li><Link to="/services" className="hover:text-foreground">{dict.nav.services}</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="font-semibold text-sm mb-3">{dict.nav.contact}</h4>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li><Link to="/about" className="hover:text-foreground">{dict.nav.about}</Link></li>
            <li><Link to="/contact" className="hover:text-foreground">{dict.nav.contact}</Link></li>
            <li><a href="https://wa.me/966537445169" className="hover:text-foreground">WhatsApp</a></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-border/60">
        <div className="mx-auto max-w-7xl px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-muted-foreground">
          <span>{dict.footer.rights}</span>
          <span>{dict.footer.medicalReview}</span>
        </div>
      </div>
    </footer>
  );
}
