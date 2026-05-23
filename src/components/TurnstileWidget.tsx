import { useEffect, useRef, useState } from "react";

/**
 * Cloudflare Turnstile invisible-ish widget.
 *
 * Loads the script lazily on mount; renders a managed widget that calls
 * `onToken` once the human-check succeeds. The token is single-use and
 * lasts ~5 minutes — consume it on the next anon API call.
 *
 * If VITE_TURNSTILE_SITE_KEY is missing (dev/staging), we silently render
 * nothing and pass a dummy token through so the flow doesn't break.
 */

interface TurnstileApi {
  render: (el: HTMLElement | string, opts: {
    sitekey: string;
    callback: (token: string) => void;
    "error-callback"?: () => void;
    "expired-callback"?: () => void;
    theme?: "auto" | "light" | "dark";
    size?: "normal" | "compact" | "flexible" | "invisible";
    action?: string;
  }) => string;
  reset: (id?: string) => void;
  remove: (id?: string) => void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
    onTurnstileLoad?: () => void;
  }
}

const SCRIPT_SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js";
const SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY as string | undefined;

let scriptLoaded = false;
let scriptLoading: Promise<void> | null = null;

function loadScript(): Promise<void> {
  if (scriptLoaded) return Promise.resolve();
  if (scriptLoading) return scriptLoading;
  scriptLoading = new Promise<void>((resolve, reject) => {
    if (document.querySelector(`script[src="${SCRIPT_SRC}"]`)) {
      const check = setInterval(() => {
        if (window.turnstile) { clearInterval(check); scriptLoaded = true; resolve(); }
      }, 50);
      setTimeout(() => { clearInterval(check); reject(new Error("turnstile timeout")); }, 8000);
      return;
    }
    const s = document.createElement("script");
    s.src = SCRIPT_SRC;
    s.async = true;
    s.defer = true;
    s.onload = () => { scriptLoaded = true; resolve(); };
    s.onerror = () => reject(new Error("turnstile script failed"));
    document.head.appendChild(s);
  });
  return scriptLoading;
}

interface Props {
  onToken: (token: string) => void;
  onError?: () => void;
  /** Set true once the user has consumed/sent the token; we'll auto-reset. */
  consumed?: boolean;
  theme?: "auto" | "light" | "dark";
  size?: "normal" | "compact" | "flexible" | "invisible";
}

export default function TurnstileWidget({ onToken, onError, consumed, theme = "auto", size = "flexible" }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const widgetIdRef = useRef<string | null>(null);
  const [skipped, setSkipped] = useState(false);

  // If no site key configured → pretend we got a token (dev/staging).
  useEffect(() => {
    if (!SITE_KEY) {
      setSkipped(true);
      onToken("dev-bypass");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (skipped || !SITE_KEY || !hostRef.current) return;
    let cancelled = false;

    loadScript()
      .then(() => {
        if (cancelled || !hostRef.current || !window.turnstile) return;
        widgetIdRef.current = window.turnstile.render(hostRef.current, {
          sitekey: SITE_KEY,
          callback: (token) => onToken(token),
          "error-callback": () => onError?.(),
          "expired-callback": () => onError?.(),
          theme,
          size,
          action: "anon-chat",
        });
      })
      .catch(() => onError?.());

    return () => {
      cancelled = true;
      try {
        if (widgetIdRef.current && window.turnstile) {
          window.turnstile.remove(widgetIdRef.current);
        }
      } catch { /* noop */ }
      widgetIdRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [skipped]);

  // Reset widget after the token has been consumed (so next message gets a fresh one)
  useEffect(() => {
    if (!consumed || !widgetIdRef.current || !window.turnstile) return;
    try { window.turnstile.reset(widgetIdRef.current); } catch { /* noop */ }
  }, [consumed]);

  if (skipped) return null;
  return <div ref={hostRef} className="flex justify-center" />;
}

/** Whether Turnstile is enabled for this build (site key present). */
export const TURNSTILE_ENABLED = Boolean(SITE_KEY);
