import { createFileRoute } from "@tanstack/react-router";
import { useT } from "@/i18n";
import VoiceAgent from "@/components/assistant/VoiceAgent";

export const Route = createFileRoute("/voice")({
  head: () => ({
    meta: [
      { title: "Voice Assistant · Eshfaa" },
      { name: "description", content: "Speak with Eshfaa AI Health Assistant in your language — voice-first, hands-free pilgrim health guidance." },
    ],
  }),
  component: VoicePage,
});

function VoicePage() {
  const { dict } = useT();
  return (
    <div className="min-h-[calc(100vh-4rem)] flex flex-col">
      <VoiceAgent />
      {/* fallback caption */}
      <p className="text-center text-xs text-muted-foreground pb-4 mt-auto">
        {dict.assistant.disclaimer}
      </p>
    </div>
  );
}
