import { createFileRoute } from "@tanstack/react-router";
import { Link } from "@tanstack/react-router";
import { Mic } from "lucide-react";
import { useT } from "@/i18n";
import ChatWindow from "@/components/assistant/ChatWindow";

export const Route = createFileRoute("/assistant")({
  head: () => ({ meta: [
    { title: "AI Health Assistant · Eshfaa" },
    { name: "description", content: "Multilingual AI Health Assistant for pilgrims — calm, evidence-based health guidance with voice and text, powered by Eshfaa." },
  ]}),
  component: AssistantPage,
});

function AssistantPage() {
  const { dict } = useT();
  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-8">
      {/* Voice mode CTA */}
      <Link
        to="/voice"
        className="flex items-center gap-4 rounded-2xl border border-accent/30 bg-accent/5 hover:bg-accent/10 px-5 py-4 mb-6 transition-colors group"
      >
        <div className="size-10 rounded-full bg-eshfaa-gradient flex items-center justify-center text-white shrink-0 group-hover:scale-105 transition-transform">
          <Mic className="size-5" />
        </div>
        <div className="min-w-0">
          <div className="font-semibold text-sm text-foreground">{dict.voice.tryVoice}</div>
          <div className="text-xs text-muted-foreground mt-0.5">{dict.voice.tryVoiceDesc}</div>
        </div>
        <div className="ms-auto text-muted-foreground text-xs shrink-0">→</div>
      </Link>

      {/* Full-width chat */}
      <div className="h-[calc(100vh-14rem)]">
        <ChatWindow />
      </div>
    </div>
  );
}


