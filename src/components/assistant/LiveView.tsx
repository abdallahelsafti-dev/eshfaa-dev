import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { Mic, MicOff, Loader2, Volume2, VolumeX, Zap, BrainCircuit, RotateCw, History, Square } from "lucide-react";
import { SourceBadge, type ContextSource } from "./SourceBadge";
import ReactMarkdown from "react-markdown";
import { toast } from "sonner";
import { showAiError } from "@/lib/ai-error";
import { useT } from "@/i18n";
import UpgradePrompt from "@/components/UpgradePrompt";

// ── Types & helpers ───────────────────────────────────────────────────────────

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
  ar: "ar-SA", en: "en-US", ur: "ur-PK", hi: "hi-IN", id: "id-ID", tr: "tr-TR", fr: "fr-FR", bn: "bn-IN",
};

function stripMarkdown(text: string): string {
  return text
    .replace(/#{1,6}\s+/g, "").replace(/\*\*(.+?)\*\*/g, "$1").replace(/\*(.+?)\*/g, "$1")
    .replace(/`{1,3}[^`]*`{1,3}/g, "").replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/^[-*+]\s+/gm, "").replace(/^\d+\.\s+/gm, "").replace(/^>{1,}\s*/gm, "")
    .replace(/_{1,2}(.+?)_{1,2}/g, "$1").replace(/~~(.+?)~~/g, "$1")
    .replace(/\n{2,}/g, ". ").replace(/\n/g, " ").trim();
}


// ── LiveView ──────────────────────────────────────────────────────────────────

export default function LiveView() {
  const { dict, locale } = useT();
  const bcp47 = LOCALE_TO_BCP47[locale] ?? "ar-SA";
  const isRtl = locale === "ar" || locale === "ur";

  // ── Chat ───────────────────────────────────────────────────────────────────
  const [modelChoice, setModelChoice] = useState<"fast" | "complex">("fast");
  const modelChoiceRef = useRef(modelChoice);
  modelChoiceRef.current = modelChoice;
  const localeRef = useRef(locale);
  localeRef.current = locale;
  const contextSourceRef = useRef<ContextSource>("none");
  const [messageSources, setMessageSources] = useState<Record<string, ContextSource>>({});
  const [chatId, setChatId] = useState(() => crypto.randomUUID());

  // ── DB session + history ───────────────────────────────────────────────────
  type HistoryMsg = { id: string; role: "user" | "assistant"; content: string; createdAt: number };
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const sessionIdRef = useRef<string | null>(null);
  const [sessions, setSessions] = useState<{ id: string; title: string; updatedAt: number }[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [historyMsgs, setHistoryMsgs] = useState<HistoryMsg[]>([]);

  const createSession = useCallback(async (): Promise<string | null> => {
    try {
      const r = await fetch("/api/chats", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "create" }),
      });
      if (!r.ok) return null;
      const data = (await r.json()) as { session: { id: string; title: string; updatedAt: number } };
      sessionIdRef.current = data.session.id;
      setSessions((prev) => [data.session, ...prev.filter((s) => s.id !== data.session.id)]);
      return data.session.id;
    } catch { return null; }
  }, []);

  const loadSession = useCallback(async (id: string, title: string) => {
    sessionIdRef.current = id;
    setChatId(id);
    setShowHistory(false);
    setHistoryMsgs([]);
    try {
      const r = await fetch(`/api/chats?sessionId=${id}`);
      if (r.ok) {
        const data = (await r.json()) as { messages: HistoryMsg[] };
        setHistoryMsgs(data.messages ?? []);
      }
    } catch { /* non-critical */ }
    toast.success(`${title || "محادثة صوتية"}`);
  }, []);

  useEffect(() => {
    fetch("/api/chats")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(async (data: { sessions: { id: string; title: string; updatedAt: number }[] }) => {
        setIsLoggedIn(true);
        setSessions(data.sessions ?? []);
        await createSession();
      })
      .catch(() => setIsLoggedIn(false));
  }, [createSession]);

  const transport = useMemo(
    () => new DefaultChatTransport({
      api: "/api/chat",
      body: {
        voice: true,
        get modelChoice() { return modelChoiceRef.current; },
        get locale() { return localeRef.current; },
        get sessionId() { return sessionIdRef.current; },
      },
      fetch: async (url, init) => {
        const response = await window.fetch(url, init as RequestInit);
        contextSourceRef.current = (response.headers.get("X-Context-Source") ?? "none") as ContextSource;
        return response;
      },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const prevStatusRef = useRef("ready");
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

  const scrollRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, status]);

  // ── TTS ────────────────────────────────────────────────────────────────────
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [speaking, setSpeaking] = useState(false);
  const [budgetError, setBudgetError] = useState<{ reason: string; message: string; tier?: string } | null>(null);
  const lastSpokenIdRef = useRef<string | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const sourceNodeRef = useRef<AudioBufferSourceNode | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const startListeningRef = useRef<() => Promise<void>>(() => Promise.resolve());

  const unlockAudio = useCallback(() => {
    if (!audioCtxRef.current) audioCtxRef.current = new AudioContext();
    if (audioCtxRef.current.state === "suspended") void audioCtxRef.current.resume();
  }, []);

  const stopSpeaking = useCallback(() => {
    try { sourceNodeRef.current?.stop(); } catch { /* already stopped */ }
    sourceNodeRef.current = null;
    if (audioRef.current) { audioRef.current.pause(); audioRef.current.src = ""; audioRef.current = null; }
    setSpeaking(false);
  }, []);

  const speak = useCallback(async (text: string) => {
    const clean = stripMarkdown(text);
    if (!clean) { setTimeout(() => void startListeningRef.current(), 400); return; }
    stopSpeaking();
    try {
      // ElevenLabs primary → Google TTS fallback (handled server-side)
      const res = await fetch("/api/tts-live", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: clean, lang: bcp47 }),
      });
      if (!res.ok) {
        // Budget / auth / profile errors → show inline upgrade prompt, do NOT restart listening
        if (res.status === 429 || res.status === 401 || res.status === 403) {
          try {
            const data = await res.clone().json() as {
              error?: string; reason?: string; message?: string; tier?: string;
            };
            if (data.error === "budget_exceeded" || data.error === "auth_required" || data.error === "profile_incomplete") {
              setBudgetError({
                reason: data.reason ?? data.error ?? "voice_unavailable",
                message: data.message ?? "Voice unavailable.",
                tier: data.tier,
              });
              return; // stop the loop
            }
          } catch { /* fall through */ }
        }
        const errText = await res.text().catch(() => res.status.toString());
        toast.error(`TTS error ${res.status}: ${errText.slice(0, 120)}`);
        setTimeout(() => void startListeningRef.current(), 600);
        return;
      }
      const data = await res.json() as { audioContent?: string; error?: string };
      if (!data.audioContent) {
        toast.error(`TTS: ${data.error ?? "no audio returned"}`);
        setTimeout(() => void startListeningRef.current(), 600);
        return;
      }

      const binary = atob(data.audioContent);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
      const blob = new Blob([bytes], { type: "audio/mpeg" });
      const url = URL.createObjectURL(blob);

      // ── Try AudioContext first (better loop control) ──
      try {
        const ctx = audioCtxRef.current && audioCtxRef.current.state !== "closed"
          ? audioCtxRef.current
          : new AudioContext();
        audioCtxRef.current = ctx;
        if (ctx.state === "suspended") await ctx.resume();
        const audioBuffer = await ctx.decodeAudioData(bytes.buffer.slice(0));
        const source = ctx.createBufferSource();
        source.buffer = audioBuffer;
        source.connect(ctx.destination);
        sourceNodeRef.current = source;
        setSpeaking(true);
        source.onended = () => {
          sourceNodeRef.current = null;
          setSpeaking(false);
          URL.revokeObjectURL(url);
          setTimeout(() => void startListeningRef.current(), 400);
        };
        source.start(0);
      } catch {
        // ── Fallback: HTML Audio element ──
        const audio = new Audio(url);
        audioRef.current = audio;
        setSpeaking(true);
        audio.onended = () => {
          URL.revokeObjectURL(url);
          audioRef.current = null;
          setSpeaking(false);
          setTimeout(() => void startListeningRef.current(), 400);
        };
        audio.onerror = () => {
          URL.revokeObjectURL(url);
          audioRef.current = null;
          setSpeaking(false);
          setTimeout(() => void startListeningRef.current(), 800);
        };
        await audio.play();
      }
    } catch (e) {
      toast.error(`Voice error: ${e instanceof Error ? e.message : String(e)}`);
      setSpeaking(false);
      setTimeout(() => void startListeningRef.current(), 800);
    }
  }, [bcp47, stopSpeaking]);

  // Auto-speak last assistant message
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

  // ── Speech Recognition ─────────────────────────────────────────────────────
  const SR = useMemo(getSpeechRecognition, []);
  const recRef = useRef<SRInstance | null>(null);
  const [listening, setListening] = useState(false);

  const stopListening = useCallback(() => {
    try { recRef.current?.stop(); } catch { /* noop */ }
    setListening(false);
  }, []);

  const sendRef = useRef<(text: string) => void>(() => {});
  sendRef.current = useCallback((text: string) => {
    if (!text.trim() || isLoading) return;
    sendMessage({ text: text.trim() });
  }, [isLoading, sendMessage]);

  const startListening = useCallback(async () => {
    if (!SR || isLoading || speaking) return;
    unlockAudio();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((t) => t.stop());
    } catch { return; }
    const rec = new SR();
    rec.lang = bcp47;
    rec.continuous = false;
    rec.interimResults = false;
    let finalText = "";
    rec.onstart = () => setListening(true);
    rec.onresult = (e) => {
      for (let i = e.resultIndex; i < e.results.length; i++) {
        if (e.results[i].isFinal) finalText += e.results[i][0]?.transcript ?? "";
      }
    };
    rec.onerror = (e) => {
      setListening(false);
      if (e.error === "no-speech") setTimeout(() => void startListeningRef.current(), 300);
    };
    rec.onend = () => {
      setListening(false);
      const text = finalText.trim();
      if (text) sendRef.current(text);
    };
    recRef.current = rec;
    try { rec.start(); } catch { /* already started */ }
  }, [SR, bcp47, isLoading, speaking, unlockAudio]);

  startListeningRef.current = startListening;

  useEffect(() => () => {
    try { recRef.current?.abort(); } catch { /* noop */ }
    stopSpeaking();
  }, [stopSpeaking]);

  // ── Auto-name session from first user message ────────────────────────────
  const [titleSet, setTitleSet] = useState(false);
  useEffect(() => {
    if (titleSet || !sessionIdRef.current || messages.length < 2) return;
    const firstUser = messages.find((m) => m.role === "user");
    if (!firstUser) return;
    const raw = firstUser.parts.map((p) => (p.type === "text" ? p.text : "")).join("").trim();
    if (!raw) return;
    const title = raw.length > 45 ? raw.slice(0, 44) + "…" : raw;
    setTitleSet(true);
    fetch("/api/chats", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "update_title", sessionId: sessionIdRef.current, title }),
    }).catch(() => {});
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messages.length]);

  const reset = useCallback(async () => {
    try { recRef.current?.abort(); } catch { /* noop */ }
    setListening(false);
    stopSpeaking();
    lastSpokenIdRef.current = null;
    setTitleSet(false);
    setMessageSources({});
    setHistoryMsgs([]);
    setChatId(crypto.randomUUID());
    if (isLoggedIn) await createSession();
  }, [stopSpeaking, isLoggedIn, createSession]);

  const isActive = listening || speaking || isLoading;

  const statusText = listening
    ? "أستمع إليك..."
    : speaking ? "يتحدث..."
    : isLoading ? dict.assistant.thinking
    : "اضغط للتحدث";

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div className="relative flex flex-col h-full bg-background">

      {/* Budget / voice-cap error shown via UpgradePrompt modal */}
      <UpgradePrompt
        open={!!budgetError}
        onOpenChange={(open) => { if (!open) setBudgetError(null); }}
        error={budgetError}
      />

      {/* History dropdown */}
      {showHistory && isLoggedIn && (
        <div className="absolute top-12 left-0 right-0 z-10 mx-3 mt-1 rounded-2xl border border-border/60 bg-card shadow-xl overflow-hidden">
          <div className="px-3 py-2 border-b border-border/40 flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground">المحادثات السابقة</span>
            <button type="button" onClick={() => setShowHistory(false)} className="text-xs text-muted-foreground hover:text-foreground">✕</button>
          </div>
          <div className="max-h-48 overflow-y-auto">
            {sessions.length === 0 ? (
              <p className="text-xs text-muted-foreground text-center py-4">لا توجد محادثات سابقة</p>
            ) : sessions.map((s) => (
              <button key={s.id} type="button"
                onClick={() => loadSession(s.id, s.title)}
                className="w-full text-start px-3 py-2.5 text-xs hover:bg-muted/60 transition-colors border-b border-border/20 last:border-0">
                <span className="font-medium truncate block">{s.title || "محادثة صوتية"}</span>
                <span className="text-muted-foreground text-[10px]">{new Date(s.updatedAt).toLocaleDateString("ar-SA")}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Controls */}
      <div className="relative flex items-center gap-2 px-3 py-2 border-b border-border/60 shrink-0">
        <div className="flex items-center gap-0.5 bg-muted/70 rounded-full p-0.5 flex-1">
          <button type="button" onClick={() => setModelChoice("fast")}
            className={`flex items-center gap-1 text-xs px-2.5 py-1 rounded-full transition-colors ${
              modelChoice === "fast" ? "bg-background shadow text-foreground font-semibold" : "text-muted-foreground hover:text-foreground"
            }`}>
            <Zap className="size-3" /> {dict.assistant.modelFast}
          </button>
          <button type="button" onClick={() => setModelChoice("complex")}
            className={`flex items-center gap-1 text-xs px-2.5 py-1 rounded-full transition-colors ${
              modelChoice === "complex" ? "bg-background shadow text-foreground font-semibold" : "text-muted-foreground hover:text-foreground"
            }`}>
            <BrainCircuit className="size-3" /> {dict.assistant.modelDeep}
          </button>
        </div>
        <button type="button"
          onClick={() => { if (speaking) stopSpeaking(); setAutoSpeak((v) => !v); }}
          className={`p-1.5 rounded-full transition-colors ${autoSpeak ? "text-primary" : "text-muted-foreground"}`}
          title={autoSpeak ? "كتم" : "تشغيل الصوت"}>
          {autoSpeak ? <Volume2 className="size-4" /> : <VolumeX className="size-4" />}
        </button>
        {isLoggedIn && (
          <button type="button" onClick={() => setShowHistory((v) => !v)}
            className={`p-1.5 rounded-full transition-colors ${showHistory ? "text-primary bg-primary/10" : "text-muted-foreground hover:text-foreground"}`}
            title="المحادثات السابقة">
            <History className="size-4" />
          </button>
        )}
        <button type="button" onClick={() => void reset()}
          className="p-1.5 rounded-full text-muted-foreground hover:text-foreground transition-colors"
          title="محادثة جديدة">
          <RotateCw className="size-4" />
        </button>
      </div>

      {/* Orb */}
      <div className="flex flex-col items-center justify-center py-6 shrink-0">
        <div className={`relative flex items-center justify-center size-32`}>
          <span aria-hidden className={`absolute inset-0 rounded-full bg-eshfaa-gradient blur-2xl transition-opacity duration-500 ${isActive ? "opacity-20" : "opacity-8"}`} />
          {isActive && (
            <>
              <span aria-hidden className="absolute inset-2 rounded-full ring-1 ring-primary/30 animate-ping" style={{ animationDuration: "1.8s" }} />
              <span aria-hidden className="absolute inset-6 rounded-full ring-1 ring-accent/40 animate-ping" style={{ animationDuration: "1.3s" }} />
            </>
          )}
          <button
            type="button"
            onClick={listening ? stopListening : startListening}
            disabled={isLoading || speaking}
            className={`relative size-20 rounded-full bg-eshfaa-gradient text-white flex items-center justify-center shadow-eshfaa-glow hover:scale-105 active:scale-95 transition-all duration-200 disabled:opacity-60 ${listening ? "scale-110" : ""}`}
          >
            {isLoading
              ? <Loader2 className="size-8 animate-spin" />
              : listening ? <MicOff className="size-8" />
              : <Mic className="size-8" />}
          </button>
        </div>
        <p className="mt-3 text-sm font-medium text-foreground/70">{statusText}</p>

        {/* Stop button — shown when active */}
        {isActive && (
          <button type="button"
            onClick={() => { stopSpeaking(); stopListening(); }}
            title="إيقاف"
            className="mt-3 inline-flex items-center gap-2 px-4 py-2 rounded-full bg-red-500 text-white text-xs font-semibold hover:bg-red-600 active:scale-95 transition-all shadow-md">
            <Square className="size-3.5 fill-current" />
            إيقاف
          </button>
        )}
      </div>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-3 space-y-3 min-h-0 border-t border-border/40">
        {historyMsgs.length === 0 && messages.length === 0 && (
          <p className="text-center text-xs text-muted-foreground pt-4">{dict.assistant.disclaimer}</p>
        )}
        {/* DB history messages */}
        {historyMsgs.map((m) => (
          m.role === "user" ? (
            <div key={m.id} className="flex justify-end" dir={isRtl ? "rtl" : "ltr"}>
              <div className="max-w-[85%] rounded-2xl px-3 py-2 bg-primary text-primary-foreground text-xs leading-relaxed">{m.content}</div>
            </div>
          ) : (
            <div key={m.id} dir={isRtl ? "rtl" : "ltr"}>
              <div className="text-[10px] font-semibold text-accent mb-0.5">{dict.brand.name}</div>
              <div className="prose prose-sm max-w-none text-foreground text-xs"><ReactMarkdown>{m.content}</ReactMarkdown></div>
            </div>
          )
        ))}
        {messages.map((m) => {
          const text = m.parts.map((p) => (p.type === "text" ? p.text : "")).join("");
          const isStreamingThis = status === "streaming" && m.role === "assistant"
            && m === [...messages].reverse().find((x) => x.role === "assistant");
          const source: ContextSource = messageSources[m.id] ?? (isStreamingThis ? contextSourceRef.current : "none");

          if (m.role === "user") return (
            <div key={m.id} className="flex justify-end" dir={isRtl ? "rtl" : "ltr"}>
              <div className="max-w-[85%] rounded-2xl px-3 py-2 bg-primary text-primary-foreground text-xs leading-relaxed">{text}</div>
            </div>
          );
          return (
            <div key={m.id} dir={isRtl ? "rtl" : "ltr"}>
              <div className="text-[10px] font-semibold text-accent mb-0.5">{dict.brand.name}</div>
              <div className="prose prose-sm max-w-none text-foreground prose-headings:text-foreground prose-strong:text-foreground text-xs">
                <ReactMarkdown>{text}</ReactMarkdown>
              </div>
              {source !== "none" && <SourceBadge source={source} />}
            </div>
          );
        })}
      </div>
    </div>
  );
}
