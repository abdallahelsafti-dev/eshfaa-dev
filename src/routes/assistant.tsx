import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Stethoscope, MessageSquare, Radio, Lock } from "lucide-react";
import { useT } from "@/i18n";
import { useSession } from "@/lib/auth-client";
import ChatWindow from "@/components/assistant/ChatWindow";
import LiveView from "@/components/assistant/LiveView";

export const Route = createFileRoute("/assistant")({
  head: () => ({ meta: [
    { title: "AI Health Assistant · Eshfaa" },
    { name: "description", content: "Multilingual AI Health Assistant for pilgrims — calm, evidence-based health guidance with voice and text, powered by Eshfaa." },
  ]}),
  component: AssistantPage,
});

type Mode = "chat" | "live";

function AssistantPage() {
  const { dict } = useT();
  const [mode, setMode] = useState<Mode>("chat");
  const { data: session } = useSession();
  const isLoggedIn = Boolean(session?.user);

  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 py-8">
      <div
        className="rounded-3xl border border-border/60 bg-card shadow-eshfaa overflow-hidden flex flex-col"
        style={{ height: "min(85vh, 780px)" }}
      >
        {/* ── Header — exact match to FloatingAssistant (no X button) ────── */}
        <div className="flex items-center gap-2.5 px-4 py-3 border-b border-border/60 bg-soft-gradient shrink-0">
          <div className="size-8 rounded-full bg-eshfaa-gradient flex items-center justify-center text-white shrink-0">
            <Stethoscope className="size-4" />
          </div>
          <span className="font-bold text-sm flex-1">إشفاء · {dict.assistant.title}</span>

          {/* Tab toggle — identical to FloatingAssistant */}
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
        </div>

        {/* ── Body ────────────────────────────────────────────────────────── */}
        <div className="flex-1 min-h-0 overflow-hidden">
          <div className={mode === "chat" ? "block h-full" : "hidden"}>
            {/* compact=h-full, defaultSidebarOpen=sidebar visible by default */}
            <ChatWindow compact defaultSidebarOpen />
          </div>
          <div className={mode === "live" && isLoggedIn ? "block h-full" : "hidden"}>
            <LiveView />
          </div>
          {mode === "live" && !isLoggedIn && (
            <div className="flex flex-col items-center justify-center h-full px-6 text-center gap-4">
              <div className="size-16 rounded-full bg-muted flex items-center justify-center">
                <Lock className="size-7 text-muted-foreground" />
              </div>
              <p className="text-base font-bold">المحادثة الصوتية المباشرة</p>
              <p className="text-sm text-muted-foreground leading-relaxed max-w-md">
                ميزة مدفوعة — سجّل دخولك واشترك في باقة شهرية أو سنوية أو مدى الحياة لتفعيل المحادثة الصوتية مع المساعد الصحي
              </p>
              <div className="flex gap-3 mt-2">
                <Link to="/login" className="text-sm px-5 py-2.5 rounded-full bg-eshfaa-gradient text-white font-semibold">
                  تسجيل الدخول
                </Link>
                <Link to="/pricing" className="text-sm px-5 py-2.5 rounded-full border border-border font-semibold">
                  عرض الباقات
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>

      <p className="text-center text-xs text-muted-foreground mt-4">{dict.assistant.disclaimer}</p>
    </div>
  );
}
