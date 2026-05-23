import { Link, useNavigate } from "@tanstack/react-router";
import { useT } from "@/i18n";
import logo from "@/assets/eshfaa.png";
import LanguageSwitcher from "./LanguageSwitcher";
import { LogIn, LogOut, Menu, User, Sparkles } from "lucide-react";
import { useState } from "react";
import { useSession, signOut } from "@/lib/auth-client";

export default function Header() {
  const { dict } = useT();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const { data: session, isPending } = useSession();
  const user = session?.user;
  const links = [
    { to: "/", label: dict.nav.home },
    { to: "/library", label: dict.nav.library },
    { to: "/assistant", label: dict.nav.assistant },
    { to: "/pricing", label: "الأسعار" },
    { to: "/services", label: dict.nav.services },
    { to: "/partners", label: dict.nav.partners },
    { to: "/about", label: dict.nav.about },
    { to: "/contact", label: dict.nav.contact },
  ] as const;

  return (
    <header className="sticky top-0 z-40 backdrop-blur-xl bg-background/75 border-b border-border/60">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 shrink-0">
          <Link to="/" className="flex items-center gap-3">
            <img src={logo} alt="Eshfaa" className="h-14 w-14 object-contain" />
            <div className="leading-tight">
              <div className="font-bold text-[17px] text-eshfaa-gradient">{dict.brand.name}</div>
              <div className="text-[10px] text-muted-foreground hidden sm:block">{dict.brand.tagline}</div>
            </div>
          </Link>
        </div>

        <nav className="hidden lg:flex items-center gap-1">
          {links.map((l) => {
            if (l.to === "/assistant") {
              return (
                <Link
                  key={l.to}
                  to={l.to}
                  className="relative inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-semibold text-blue-600 dark:text-blue-400 rounded-xl ring-1 ring-blue-400/50 bg-blue-500/8 hover:bg-blue-500/15 hover:ring-blue-400/80 shadow-[0_0_12px_rgba(59,130,246,0.2)] hover:shadow-[0_0_18px_rgba(59,130,246,0.35)] transition-all duration-200"
                  activeProps={{ className: "relative inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-semibold text-blue-600 dark:text-blue-400 rounded-xl ring-1 ring-blue-500/70 bg-blue-500/15 shadow-[0_0_18px_rgba(59,130,246,0.35)] transition-all duration-200" }}
                  activeOptions={{ exact: false }}
                >
                  <Sparkles className="size-3.5 shrink-0" />
                  {l.label}
                  {/* pulsing dot */}
                  <span className="absolute -top-1 -right-1 size-2 rounded-full bg-blue-500 ring-2 ring-background animate-pulse" />
                </Link>
              );
            }
            return (
              <Link
                key={l.to}
                to={l.to}
                className="px-3 py-2 text-sm font-medium text-foreground/70 hover:text-foreground rounded-lg hover:bg-muted transition-colors"
                activeProps={{ className: "px-3 py-2 text-sm font-semibold text-primary rounded-lg bg-muted" }}
                activeOptions={{ exact: l.to === "/" }}
              >
                {l.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <LanguageSwitcher />

          {/* Auth buttons */}
          {!isPending && (
            user ? (
              <div className="hidden lg:flex items-center gap-2">
                <Link
                  to="/profile"
                  className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-muted-foreground hover:text-foreground rounded-lg hover:bg-muted transition-colors"
                >
                  <User className="size-4" />
                  {dict.nav.profile}
                </Link>
                <button
                  onClick={() => signOut().then(() => navigate({ to: "/" }))}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-muted-foreground hover:text-foreground rounded-lg hover:bg-muted transition-colors"
                >
                  <LogOut className="size-4" />
                  {dict.auth.signOut}
                </button>
              </div>
            ) : (
              <Link
                to="/login"
                className="hidden lg:flex items-center gap-1.5 px-4 py-2 text-sm font-medium bg-primary text-primary-foreground rounded-full hover:bg-primary/90 transition-colors"
              >
                <LogIn className="size-4" />
                {dict.auth.signIn.submit}
              </Link>
            )
          )}

          <button
            className="lg:hidden p-2 rounded-lg hover:bg-muted"
            onClick={() => setOpen((o) => !o)}
            aria-label="Menu"
          >
            <Menu className="size-5" />
          </button>
        </div>
      </div>

      {open && (
        <nav className="lg:hidden border-t border-border/60 bg-background">
          <div className="mx-auto max-w-7xl px-4 py-2 flex flex-col">
            {links.map((l) => (
              <Link
                key={l.to}
                to={l.to}
                onClick={() => setOpen(false)}
                className={`flex items-center gap-2 px-3 py-3 text-base rounded-xl ${l.to === "/assistant" ? "text-blue-600 dark:text-blue-400 font-semibold ring-1 ring-blue-400/40 bg-blue-500/8 my-0.5" : "text-foreground/80 hover:bg-muted"}`}
                activeProps={{ className: l.to === "/assistant" ? "flex items-center gap-2 px-3 py-3 text-base font-semibold text-blue-600 dark:text-blue-400 ring-1 ring-blue-500/60 bg-blue-500/12 rounded-xl my-0.5" : "px-3 py-3 text-base font-semibold text-primary bg-muted rounded-lg" }}
                activeOptions={{ exact: l.to === "/" }}
              >
                {l.to === "/assistant" && <Sparkles className="size-4 shrink-0" />}
                {l.label}
              </Link>
            ))}
            <div className="border-t border-border/60 mt-2 pt-2">
              {user ? (
                <>
                  <Link
                    to="/profile"
                    onClick={() => setOpen(false)}
                    className="flex items-center gap-2 px-3 py-3 text-base text-foreground/80 hover:bg-muted rounded-lg"
                  >
                    <User className="size-4" /> {dict.nav.profile}
                  </Link>
                  <button
                    onClick={() => { setOpen(false); void signOut().then(() => navigate({ to: "/" })); }}
                    className="w-full text-left flex items-center gap-2 px-3 py-3 text-base text-muted-foreground hover:bg-muted rounded-lg"
                  >
                    <LogOut className="size-4" /> {dict.auth.signOut}
                  </button>
                </>
              ) : (
                <Link
                  to="/login"
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-2 px-3 py-3 text-base font-medium text-primary hover:bg-muted rounded-lg"
                >
                  <LogIn className="size-4" /> {dict.auth.signIn.submit}
                </Link>
              )}
            </div>
          </div>
        </nav>
      )}
    </header>
  );
}
