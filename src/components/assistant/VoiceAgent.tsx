import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Mic,
  MicOff,
  Loader2,
  AlertCircle,
  Volume2,
  VolumeX,
  RotateCw,
  ArrowLeft,
} from "lucide-react";
import { Link } from "@tanstack/react-router";
import ReactMarkdown from "react-markdown";
import { toast } from "sonner";
import { showAiError } from "@/lib/ai-error";
import { useT } from "@/i18n";
import { SourceBadge, type ContextSource } from "./SourceBadge";


// ── Web Speech API typings ────────────────────────────────────────────────────

type SRResultEvent = {
  results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }>;
  resultIndex: number;
};
type SRErrorEvent = { error: string; message?: string };
interface SRInstance {
  lang: string; continuous: boolean; interimResults: boolean;
  start: () => void; stop: () => void; abort: () => void;
  onresult: ((e: SRResultEvent) => void) | null;
  onerror: ((e: SRErrorEvent) => void) | null;
  onend: (() => void) | null; onstart: (() => void) | null;
}
type SRConstructor = new () => SRInstance;

function getSpeechRecognition(): SRConstructor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: SRConstructor; webkitSpeechRecognition?: SRConstructor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

const LOCALE_TO_BCP47: Record<string, string> = {
  ar: "ar-SA", en: "en-US", ur: "ur-PK", hi: "hi-IN", id: "id-ID", tr: "tr-TR",
};

const LOCALE_TO_LANG_NAME: Record<string, string> = {
  ar: "العربية", en: "English", ur: "اردو", hi: "हिन्दी", id: "Bahasa Indonesia", tr: "Türkçe",
};


function stripMarkdown(text: string): string {
  return text
    .replace(/#{1,6}\s+/g, "")          // headings
    .replace(/\*\*(.+?)\*\*/g, "$1")    // bold
    .replace(/\*(.+?)\*/g, "$1")        // italic
    .replace(/`{1,3}[^`]*`{1,3}/g, "") // inline/block code
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1") // links → label only
    .replace(/^[-*+]\s+/gm, "")        // bullet points
    .replace(/^\d+\.\s+/gm, "")        // numbered lists
    .replace(/^>{1,}\s*/gm, "")        // blockquotes
    .replace(/_{1,2}(.+?)_{1,2}/g, "$1") // underscores
    .replace(/~~(.+?)~~/g, "$1")       // strikethrough
    .replace(/\n{2,}/g, ". ")          // paragraph breaks → pause
    .replace(/\n/g, " ")
    .trim();
}


// ── Main component ────────────────────────────────────────────────────────────

export default function VoiceAgent({ compact = false }: { compact?: boolean }) {
  const { dict, locale } = useT();
  const bcp47 = LOCALE_TO_BCP47[locale] ?? "ar-SA";
  const langName = LOCALE_TO_LANG_NAME[locale] ?? "العربية";
  const isRtl = locale === "ar" || locale === "ur";

  // ── Chat transport ─────────────────────────────────────────────────────────
  const localeRef = useRef(locale);
  localeRef.current = locale;
  const contextSourceRef = useRef<ContextSource>("none");
  const [messageSources, setMessageSources] = useState<Record<string, ContextSource>>({});
  const [chatId, setChatId] = useState(() => crypto.randomUUID());

  const transport = useMemo(
    () => new DefaultChatTransport({
      api: "/api/chat",
      body: { voice: true, get locale() { return localeRef.current; } },
      fetch: async (url, init) => {
        const response = await window.fetch(url, init as RequestInit);
        contextSourceRef.current = (response.headers.get("X-Context-Source") ?? "none") as ContextSource;
        return response;
      },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const prevStatusRef = useRef<string>("ready");
  const { messages, sendMessage, status } = useChat({
    id: chatId,
    transport,
    onError: (e) => showAiError(e),
  });
  const isLoading = status === "submitted" || status === "streaming";

  useEffect(() => {
    if (prevStatusRef.current === "streaming" && status === "ready") {
      const last = [...messages].reverse().find((m) => m.role === "assistant");
      if (last && contextSourceRef.current !== "none") {
        setMessageSources((prev) => ({ ...prev, [last.id]: contextSourceRef.current }));
      }
    }
    prevStatusRef.current = status;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  // ── Speech Recognition ─────────────────────────────────────────────────────
  const SR = useMemo(getSpeechRecognition, []);
  const recognitionSupported = !!SR;
  const recRef = useRef<SRInstance | null>(null);
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState("");
  const [micError, setMicError] = useState<string | null>(null);

  const stopListening = useCallback(() => {
    try { recRef.current?.stop(); } catch { /* noop */ }
    setListening(false);
  }, []);

  const startListening = useCallback(async () => {
    if (!SR) return;
    setMicError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((t) => t.stop());
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      setMicError(msg);
      return;
    }
    const rec = new SR();
    rec.lang = bcp47;
    rec.continuous = false;
    rec.interimResults = true;
    let finalText = "";
    rec.onstart = () => setListening(true);
    rec.onresult = (e) => {
      let interimText = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i];
        const transcript = res[0]?.transcript ?? "";
        if (res.isFinal) finalText += transcript;
        else interimText += transcript;
      }
      setInterim(interimText);
    };
    rec.onerror = (e) => {
      setListening(false);
      if (e.error !== "no-speech" && e.error !== "aborted") setMicError(e.message || e.error);
    };
    rec.onend = () => {
      setListening(false);
      setInterim("");
      const text = finalText.trim();
      if (text) sendMessage({ text });
    };
    recRef.current = rec;
    try { rec.start(); } catch { /* already started */ }
  }, [SR, bcp47, sendMessage]);

  useEffect(() => () => { try { recRef.current?.abort(); } catch { /* noop */ } }, []);

  // ── Speech Synthesis (Google TTS) ─────────────────────────────────────────
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [speaking, setSpeaking] = useState(false);
  const lastSpokenIdRef = useRef<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const stopSpeaking = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.src = "";
      audioRef.current = null;
    }
    setSpeaking(false);
  }, []);

  const speak = useCallback(async (text: string) => {
    const clean = stripMarkdown(text);
    if (!clean) return;
    stopSpeaking();
    try {
      const res = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: clean, lang: bcp47 }),
      });
      if (!res.ok) return;
      const { audioContent } = await res.json() as { audioContent: string };
      if (!audioContent) return;

      const binary = atob(audioContent);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
      const blob = new Blob([bytes], { type: "audio/mpeg" });
      const url = URL.createObjectURL(blob);

      const audio = new Audio(url);
      audioRef.current = audio;
      setSpeaking(true);
      audio.onended = () => { URL.revokeObjectURL(url); setSpeaking(false); };
      audio.onerror = () => { URL.revokeObjectURL(url); setSpeaking(false); };
      await audio.play();
    } catch {
      setSpeaking(false);
    }
  }, [bcp47, stopSpeaking]);

  const lastAssistant = useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i].role === "assistant") return messages[i];
    }
    return null;
  }, [messages]);

  useEffect(() => {
    if (!autoSpeak || isLoading || !lastAssistant) return;
    if (lastSpokenIdRef.current === lastAssistant.id) return;
    const raw = lastAssistant.parts.map((p) => (p.type === "text" ? p.text : "")).join("").trim();
    if (!raw) return;
    lastSpokenIdRef.current = lastAssistant.id;
    speak(raw);
  }, [autoSpeak, isLoading, lastAssistant, speak]);

  // ── Derived state ──────────────────────────────────────────────────────────
  const isActive = listening || speaking || isLoading;
  const statusText = listening
    ? dict.voice.listening
    : speaking ? dict.voice.speaking
    : isLoading ? dict.assistant.thinking
    : dict.voice.idle;

  const reset = () => {
    stopListening(); stopSpeaking();
    lastSpokenIdRef.current = null;
    setMessageSources({});
    setChatId(crypto.randomUUID());
  };

  const scrollRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div className="flex-1 flex flex-col min-h-0 bg-gradient-to-b from-background via-background to-muted/30">

      {/* Top bar */}
      <div className="flex items-center justify-between px-4 sm:px-6 py-4 border-b border-border/60 bg-background/80 backdrop-blur-sm shrink-0">
        {compact ? (
          <span className="text-sm font-semibold text-foreground/80">{dict.voice.title}</span>
        ) : (
          <Link
            to="/assistant"
            className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="size-4" />
            {dict.voice.backToChat}
          </Link>
        )}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => { if (speaking) stopSpeaking(); setAutoSpeak((v) => !v); }}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
              autoSpeak
                ? "border-primary/40 bg-primary/10 text-primary"
                : "border-border bg-muted/40 text-muted-foreground"
            }`}
            aria-pressed={autoSpeak}
          >
            {autoSpeak ? <Volume2 className="size-3.5" /> : <VolumeX className="size-3.5" />}
            {autoSpeak ? dict.voice.speakerOn : dict.voice.speakerOff}
          </button>
          <button
            type="button" onClick={reset}
            className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-xs text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
            title={dict.assistant.newConversation}
          >
            <RotateCw className="size-3.5" />
          </button>
        </div>
      </div>

      {/* Title — full page only */}
      {!compact && (
        <div className="text-center pt-8 pb-4 shrink-0">
          <h1 className="text-2xl font-bold tracking-tight">{dict.voice.title}</h1>
          <p className="text-sm text-muted-foreground mt-1">{dict.voice.subtitle}</p>
        </div>
      )}

      {/* Orb */}
      <div className="flex flex-col items-center shrink-0 py-2">
        <div className={`relative flex items-center justify-center ${compact ? "size-36 sm:size-40" : "size-52 sm:size-60"}`}>
          <span aria-hidden className={`absolute inset-0 rounded-full bg-eshfaa-gradient blur-3xl transition-opacity duration-500 ${isActive ? "opacity-25" : "opacity-10"}`} />
          {isActive && (
            <>
              <span aria-hidden className="absolute inset-4 rounded-full ring-1 ring-primary/25 animate-ping" style={{ animationDuration: "1.8s" }} />
              <span aria-hidden className="absolute inset-10 rounded-full ring-1 ring-accent/35 animate-ping" style={{ animationDuration: "1.4s" }} />
              <span aria-hidden className="absolute inset-16 rounded-full ring-2 ring-primary/45 animate-pulse" />
            </>
          )}
          <button
            type="button"
            onClick={listening ? stopListening : startListening}
            disabled={!recognitionSupported || isLoading}
            aria-label={listening ? dict.voice.stop : dict.voice.start}
            className={`relative rounded-full bg-eshfaa-gradient text-white flex items-center justify-center shadow-eshfaa-glow hover:scale-[1.04] active:scale-[0.97] transition-all duration-200 disabled:opacity-60 disabled:cursor-not-allowed focus:outline-none focus:ring-4 focus:ring-primary/30 ${listening ? "scale-[1.06]" : ""} ${compact ? "size-20 sm:size-24" : "size-32 sm:size-36"}`}
          >
            {isLoading ? <Loader2 className={`animate-spin ${compact ? "size-9" : "size-14"}`} />
              : listening ? <MicOff className={compact ? "size-9" : "size-14"} />
              : <Mic className={compact ? "size-9" : "size-14"} />}
          </button>
        </div>
        <p className="mt-3 text-base font-semibold text-foreground/80">{statusText}</p>
        <p className="mt-0.5 text-xs text-muted-foreground">{langName}</p>
      </div>

      {/* Conversation */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 sm:px-8 py-4 min-h-0 flex flex-col gap-4 max-w-2xl mx-auto w-full">
        {messages.length === 0 && !interim && (
          <div className="grid sm:grid-cols-2 gap-2 mt-4">
            {dict.assistant.suggestions.slice(0, 4).map((s) => (
              <button key={s} onClick={() => sendMessage({ text: s })} dir={isRtl ? "rtl" : "ltr"}
                className="text-start text-sm p-3 rounded-2xl border border-border/60 bg-muted/40 hover:bg-muted hover:border-accent/40 transition-colors leading-relaxed">
                {s}
              </button>
            ))}
          </div>
        )}

        {messages.map((m) => {
          const text = m.parts.map((p) => (p.type === "text" ? p.text : "")).join("");
          const isStreamingThis = status === "streaming" && m.role === "assistant" && m === [...messages].reverse().find((x) => x.role === "assistant");
          const source: ContextSource = messageSources[m.id] ?? (isStreamingThis ? contextSourceRef.current : "none");

          if (m.role === "user") {
            return (
              <div key={m.id} className="flex justify-end" dir={isRtl ? "rtl" : "ltr"}>
                <div className="max-w-[80%] rounded-2xl px-4 py-2.5 bg-primary text-primary-foreground text-sm leading-relaxed">{text}</div>
              </div>
            );
          }
          return (
            <div key={m.id} dir={isRtl ? "rtl" : "ltr"} className="max-w-[85%]">
              <div className="text-[10px] font-semibold text-accent mb-1">{dict.brand.name}</div>
              <div className="rounded-2xl bg-muted/50 border border-border/50 px-4 py-3 text-sm leading-relaxed">
                <div className="prose prose-sm max-w-none text-foreground prose-headings:text-foreground prose-strong:text-foreground">
                  <ReactMarkdown>{text}</ReactMarkdown>
                </div>
                {source !== "none" && <SourceBadge source={source} />}
              </div>
            </div>
          );
        })}

        {(interim || (isLoading && status === "submitted")) && (
          <div dir={isRtl ? "rtl" : "ltr"} className="flex justify-end">
            <div className="max-w-[80%] rounded-2xl px-4 py-2.5 bg-primary/20 border border-primary/30 text-sm text-foreground/70 italic animate-pulse leading-relaxed">
              {interim || dict.assistant.thinking}
            </div>
          </div>
        )}
      </div>

      {/* Errors */}
      <div className="shrink-0 px-4 sm:px-8 max-w-2xl mx-auto w-full pb-2 space-y-2">
        {!recognitionSupported && (
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-3 flex items-start gap-2 text-xs text-amber-700 dark:text-amber-400">
            <AlertCircle className="size-4 shrink-0 mt-0.5" /><span>{dict.voice.unsupported}</span>
          </div>
        )}
        {micError && (
          <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-3 flex items-start gap-2 text-xs text-destructive">
            <AlertCircle className="size-4 shrink-0 mt-0.5" /><span>{micError}</span>
          </div>
        )}
      </div>

      {/* Hint */}
      <div className="shrink-0 text-center px-6 pb-6 pt-2">
        <p className="text-xs text-muted-foreground max-w-sm mx-auto leading-relaxed">{dict.voice.hint}</p>
      </div>
    </div>
  );
}
