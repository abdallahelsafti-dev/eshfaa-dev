import { toast } from "sonner";

const WA = "https://wa.me/966537445169";

/**
 * Show a user-friendly AI error toast.
 * Replaces raw Gemini / AI gateway errors with a calm Arabic message
 * and a WhatsApp support link.
 */
export function showAiError(err?: unknown) {
  const raw = (err instanceof Error ? err.message : String(err ?? "")).toLowerCase();

  // Detect quota / rate-limit / overload signals
  const isBusy =
    raw.includes("429") || raw.includes("quota") ||
    raw.includes("rate") || raw.includes("overload") ||
    raw.includes("capacity") || raw.includes("unavailable") ||
    raw.includes("502") || raw.includes("503") || raw.includes("504") ||
    raw.includes("gateway");

  const msg = isBusy
    ? "المساعد مشغول حالياً بخدمة عدد كبير من الحجاج. يرجى المحاولة مرة أخرى بعد لحظات."
    : "تعذّر الاتصال بالمساعد. يرجى المحاولة مرة أخرى.";

  toast.error(msg, {
    duration: 8000,
    action: {
      label: "تواصل معنا واتساب",
      onClick: () => window.open(WA, "_blank"),
    },
  });
}
