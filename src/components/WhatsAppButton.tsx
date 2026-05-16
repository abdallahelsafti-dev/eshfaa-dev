import { MessageCircle } from "lucide-react";
import { useT } from "@/i18n";

export default function WhatsAppButton() {
  const { dict } = useT();
  return (
    <a
      href="https://wa.me/966537445169"
      target="_blank"
      rel="noreferrer"
      aria-label={dict.cta.whatsapp}
      className="fixed bottom-6 end-6 z-40 group flex items-center gap-2 rounded-full bg-[#25D366] text-white px-4 py-3 shadow-eshfaa-glow hover:scale-105 transition-transform"
    >
      <MessageCircle className="size-5" />
      <span className="hidden sm:inline text-sm font-semibold">{dict.cta.whatsapp}</span>
    </a>
  );
}
