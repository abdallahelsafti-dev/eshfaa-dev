import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Stethoscope, MessageSquare, Radio } from "lucide-react";
import { useT } from "@/i18n";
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
              className={`flex items-center gap-1 text-xs px-2.5 py-1 rounded-full transition-colors ${
                mode === "live"
                  ? "bg-red-500/10 text-red-600 dark:text-red-400 font-semibold shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Radio className={`size-3 ${mode === "live" ? "animate-pulse" : ""}`} />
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
          <div className={mode === "live" ? "block h-full" : "hidden"}>
            <LiveView />
          </div>
        </div>
      </div>

      <p className="text-center text-xs text-muted-foreground mt-4">{dict.assistant.disclaimer}</p>
    </div>
  );
}
