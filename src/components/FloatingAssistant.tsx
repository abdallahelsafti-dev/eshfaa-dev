import { useState } from "react";
import { Stethoscope, X, MessageSquare, Radio, Lock } from "lucide-react";
import { Link } from "@tanstack/react-router";
import UnifiedChat from "./assistant/UnifiedChat";
import LiveView from "./assistant/LiveView";
import { useSession } from "@/lib/auth-client";

type Mode = "chat" | "live";

export default function FloatingAssistant() {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<Mode>("chat");
  const { data: session } = useSession();
  const isLoggedIn = Boolean(session?.user);

  return (
    <>
      {/* ── Floating panel ──────────────────────────────────────────────────── */}
      {open && (
        <div
          className="fixed z-50 bottom-24 right-4 left-4 md:left-auto md:right-6 md:w-[400px] rounded-3xl border border-border/60 bg-card shadow-2xl flex flex-col overflow-hidden"
          style={{ height: "min(580px, calc(100dvh - 7rem))" }}
        >
          {/* ── Fixed header ─────────────────────────────────────────────── */}
          <div className="flex items-center gap-2.5 px-4 py-3 border-b border-border/60 bg-soft-gradient shrink-0">
            <div className="size-8 rounded-full bg-eshfaa-gradient flex items-center justify-center text-white shrink-0">
              <Stethoscope className="size-4" />
            </div>
            <span className="font-bold text-sm flex-1">إشفاء</span>

            {/* Tab toggle */}
            <div className="flex items-center gap-0.5 bg-muted/60 rounded-full p-0.5">
              <button
                type="button"
                onClick={() => setMode("chat")}
                className={`flex items-center gap-1 text-xs px-2.5 py-1 rounded-full transition-colors ${
                  mode === "chat"
                    ? "bg-background shadow-sm text-foreground font-semibold"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <MessageSquare className="size-3" /> محادثة
              </button>
              <button
                type="button"
                onClick={() => setMode("live")}
                disabled={!isLoggedIn}
                title={isLoggedIn ? "" : "سجّل دخولك لتفعيل المحادثة الصوتية"}
                className={`flex items-center gap-1 text-xs px-2.5 py-1 rounded-full transition-colors ${
                  !isLoggedIn
                    ? "text-muted-foreground/50 cursor-not-allowed"
                    : mode === "live"
                      ? "bg-red-500/10 text-red-600 dark:text-red-400 font-semibold shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {isLoggedIn ? (
                  <Radio className={`size-3 ${mode === "live" ? "animate-pulse" : ""}`} />
                ) : (
                  <Lock className="size-3" />
                )}
                مباشر
              </button>
            </div>

            <button
              type="button"
              onClick={() => setOpen(false)}
              className="p-1.5 rounded-lg hover:bg-muted/60 text-muted-foreground transition-colors"
              aria-label="Close"
            >
              <X className="size-4" />
            </button>
          </div>

          {/* ── Body — keep both mounted to preserve state ────────────────── */}
          <div className="flex-1 min-h-0 overflow-hidden">
            <div className={mode === "chat" ? "block h-full" : "hidden"}>
              <UnifiedChat />
            </div>
            <div className={mode === "live" && isLoggedIn ? "block h-full" : "hidden"}>
              <LiveView />
            </div>
            {/* Locked state for live tab when user isn't logged in */}
            {mode === "live" && !isLoggedIn && (
              <div className="flex flex-col items-center justify-center h-full px-6 text-center gap-3">
                <div className="size-14 rounded-full bg-muted flex items-center justify-center">
                  <Lock className="size-6 text-muted-foreground" />
                </div>
                <p className="text-sm font-semibold">المحادثة الصوتية المباشرة</p>
                <p className="text-xs text-muted-foreground leading-relaxed max-w-[260px]">
                  ميزة مدفوعة — سجّل دخولك واشترك للحصول على محادثة صوتية مع المساعد الصحي
                </p>
                <div className="flex gap-2 mt-2">
                  <Link to="/login" className="text-xs px-4 py-2 rounded-full bg-eshfaa-gradient text-white font-semibold">
                    تسجيل الدخول
                  </Link>
                  <Link to="/pricing" className="text-xs px-4 py-2 rounded-full border border-border font-semibold">
                    الباقات
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── FAB ─────────────────────────────────────────────────────────────── */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? "Close assistant" : "Open AI assistant"}
        className="fixed bottom-6 right-6 z-50 size-14 rounded-full bg-eshfaa-gradient text-white shadow-eshfaa-glow hover:scale-105 active:scale-95 transition-all duration-200 flex items-center justify-center"
      >
        {open ? <X className="size-6" /> : <Stethoscope className="size-6" />}
      </button>
    </>
  );
}
