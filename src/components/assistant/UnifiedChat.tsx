import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Send, Loader2, Volume2, VolumeX, Mic, MicOff, Square,
  RotateCw, Zap, BrainCircuit,
} from "lucide-react";
import ReactMarkdown from "react-markdown";
import { toast } from "sonner";
import { showAiError } from "@/lib/ai-error";
import { useT } from "@/i18n";
import TurnstileWidget, { TURNSTILE_ENABLED } from "@/components/TurnstileWidget";
import UpgradePrompt, { type BudgetErrorInfo } from "@/components/UpgradePrompt";
import UsageIndicator, { type UsageIndicatorHandle } from "@/components/UsageIndicator";

import { SourceBadge, type ContextSource } from "./SourceBadge";

type BudgetError = BudgetErrorInfo;

type SRResultEvent = {
  results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }>;
  resultIndex: number;
};
interface SRInstance {
  lang: string; continuous: boolean; interimResults: boolean;
  start: () => void; stop: () => void; abort: () => void;
  onresult: ((e: SRResultEvent) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null; onstart: (() => void) | null;
}
type SRConstructor = new () => SRInstance;

// ── Helpers ───────────────────────────────────────────────────────────────────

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
    .replace(/#{1,6}\s+/g, "")
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/\*(.+?)\*/g, "$1")
    .replace(/`{1,3}[^`]*`{1,3}/g, "")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/^[-*+]\s+/gm, "")
    .replace(/^\d+\.\s+/gm, "")
    .replace(/^>{1,}\s*/gm, "")
    .replace(/_{1,2}(.+?)_{1,2}/g, "$1")
    .replace(/~~(.+?)~~/g, "$1")
    .replace(/\n{2,}/g, ". ")
    .replace(/\n/g, " ")
    .trim();
}

// ── Main component ────────────────────────────────────────────────────────────

export default function UnifiedChat() {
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

  // ── DB session (logged-in users only) ─────────────────────────────────────
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const sessionIdRef = useRef<string | null>(null);

  // ── Anon Turnstile + budget error UX ──────────────────────────────────────
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [turnstileConsumed, setTurnstileConsumed] = useState(false);
  const turnstileTokenRef = useRef<string | null>(null);
  turnstileTokenRef.current = turnstileToken;
  const [budgetError, setBudgetError] = useState<BudgetError | null>(null);
  const skipNextErrorRef = useRef(false);
  const usageIndicatorRef = useRef<UsageIndicatorHandle>(null);

  const createSession = useCallback(async (): Promise<string | null> => {
    try {
      const r = await fetch("/api/chats", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "create" }),
      });
      if (!r.ok) return null;
      const data = (await r.json()) as { session: { id: string } };
      sessionIdRef.current = data.session.id;
      return data.session.id;
    } catch { return null; }
  }, []);

  useEffect(() => {
    fetch("/api/chats")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(async () => {
        setIsLoggedIn(true);
        await createSession();
      })
      .catch(() => setIsLoggedIn(false));
  }, [createSession]);

  const transport = useMemo(
    () => new DefaultChatTransport({
      api: "/api/chat",
      body: {
        voice: false,
        get modelChoice() { return modelChoiceRef.current; },
        get locale() { return localeRef.current; },
        get sessionId() { return sessionIdRef.current; },
        get turnstileToken() { return turnstileTokenRef.current; },
      },
      fetch: async (url, init) => {
        const response = await window.fetch(url, init as RequestInit);
        contextSourceRef.current = (response.headers.get("X-Context-Source") ?? "none") as ContextSource;

        // Intercept budget / Turnstile / profile errors → show inline UpgradePrompt
        if (response.status === 429 || response.status === 401 || response.status === 403) {
          try {
            const data = await response.clone().json() as {
              error?: string;
              reason?: string;
              message?: string;
              tier?: string;
              remaining?: { messages: number; tokens: number };
            };
            if (data.error === "budget_exceeded" || data.error === "turnstile_required" || data.error === "profile_incomplete") {
              skipNextErrorRef.current = true;
              setBudgetError({
                reason: data.reason ?? data.error ?? "limit_reached",
                message: data.message ?? "Limit reached.",
                tier: data.tier,
                remaining: data.remaining,
              });
              if (data.error === "turnstile_required") {
                setTurnstileToken(null);
                setTurnstileConsumed(false);
              }
            }
          } catch { /* ignore parse errors */ }
        } else {
          // Successful request → token was consumed
          setTurnstileConsumed(true);
        }
        return response;
      },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const prevStatusRef = useRef("ready");
  const { messages, sendMessage, status, stop: stopStream } = useChat({
    id: chatId,
    transport,
    onError: (e) => {
      if (skipNextErrorRef.current) {
        skipNextErrorRef.current = false;
        return;
      }
      showAiError(e);
    },
  });
  const isLoading = status === "submitted" || status === "streaming";

  useEffect(() => {
    if (prevStatusRef.current === "streaming" && status === "ready") {
      const last = [...messages].reverse().find((m) => m.role === "assistant");
      if (last && contextSourceRef.current !== "none") {
        setMessageSources((prev) => ({ ...prev, [last.id]: contextSourceRef.current }));
      }
      // Refresh usage indicator once the server has recorded this message's tokens.
      void usageIndicatorRef.current?.refresh();
    }
    prevStatusRef.current = status;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  // ── Input ──────────────────────────────────────────────────────────────────
  const [input, setInput] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const send = useCallback((text: string) => {
    const t = text.trim();
    if (!t || isLoading) return;

    // Anon users must complete Turnstile (if enabled) on the first message
    if (!isLoggedIn && TURNSTILE_ENABLED && !turnstileTokenRef.current) {
      toast.error("يرجى إكمال التحقق البشري أولاً");
      return;
    }
    if (budgetError) setBudgetError(null);
    sendMessage({ text: t });
    setInput("");
  }, [isLoading, sendMessage, isLoggedIn, budgetError]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, status]);

  // ── TTS (Google) ───────────────────────────────────────────────────────────
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [speaking, setSpeaking] = useState(false);
  const lastSpokenIdRef = useRef<string | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const sourceNodeRef = useRef<AudioBufferSourceNode | null>(null);

  const stopSpeaking = useCallback(() => {
    try { sourceNodeRef.current?.stop(); } catch { /* already stopped */ }
    sourceNodeRef.current = null;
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

      const ctx = audioCtxRef.current ?? new AudioContext();
      audioCtxRef.current = ctx;
      if (ctx.state === "suspended") await ctx.resume();

      const audioBuffer = await ctx.decodeAudioData(bytes.buffer);
      const source = ctx.createBufferSource();
      source.buffer = audioBuffer;
      source.connect(ctx.destination);
      sourceNodeRef.current = source;
      setSpeaking(true);
      source.onended = () => { sourceNodeRef.current = null; setSpeaking(false); };
      source.start(0);
    } catch {
      setSpeaking(false);
    }
  }, [bcp47, stopSpeaking]);

  // Auto-speak when AI finishes responding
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

  // ── Mic / Dictation ────────────────────────────────────────────────────────
  const SR = useMemo(getSpeechRecognition, []);
  const recRef = useRef<SRInstance | null>(null);
  const [listening, setListening] = useState(false);

  const toggleMic = useCallback(async () => {
    if (listening) {
      try { recRef.current?.stop(); } catch { /* noop */ }
      return;
    }
    if (!SR) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((t) => t.stop());
    } catch { return; }
    const rec = new SR();
    rec.lang = bcp47;
    rec.continuous = false;
    rec.interimResults = true;
    rec.onstart = () => setListening(true);
    rec.onresult = (e) => {
      let text = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        text += e.results[i][0]?.transcript ?? "";
      }
      if (text) setInput(text);
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    recRef.current = rec;
    try { rec.start(); } catch { /* noop */ }
  }, [SR, bcp47, listening]);

  useEffect(() => () => { try { recRef.current?.abort(); } catch { /* noop */ } }, []);

  // ── Auto-name session from first user message ─────────────────────────────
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

  // ── Save partial response on stop ─────────────────────────────────────────
  const savePartialRef = useRef<((msgs: typeof messages) => void) | null>(null);
  savePartialRef.current = (msgs: typeof messages) => {
    if (!sessionIdRef.current) return;
    const lastAssistant = [...msgs].reverse().find((m) => m.role === "assistant");
    if (!lastAssistant) return;
    const partial = lastAssistant.parts.map((p) => (p.type === "text" ? p.text : "")).join("").trim();
    if (!partial) return;
    fetch("/api/chats", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "save_message",
        sessionId: sessionIdRef.current,
        role: "assistant",
        content: partial + (status === "streaming" ? "\n\n---\n*[توقف الرد]*" : ""),
      }),
    }).catch(() => {});
  };

  const reset = useCallback(async () => {
    stopSpeaking();
    lastSpokenIdRef.current = null;
    setMessageSources({});
    setTitleSet(false);
    setChatId(crypto.randomUUID());
    if (isLoggedIn) await createSession();
  }, [stopSpeaking, isLoggedIn, createSession]);

  const isEmpty = messages.length === 0;

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <>
    <UpgradePrompt
      open={!!budgetError}
      onOpenChange={(open) => { if (!open) setBudgetError(null); }}
      error={budgetError}
    />
    <div className="flex flex-col h-full bg-background">

      {/* Header */}
      <div className="flex items-center gap-2 px-3 py-2 border-b border-border/60 bg-soft-gradient shrink-0">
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

        {speaking && (
          <span className="flex items-center gap-1 text-[10px] text-primary animate-pulse">
            <Volume2 className="size-3" /> يتحدث
          </span>
        )}

        <UsageIndicator ref={usageIndicatorRef} />

        <button type="button"
          onClick={() => { if (speaking) stopSpeaking(); setAutoSpeak((v) => !v); }}
          className={`p-1.5 rounded-full transition-colors ${autoSpeak ? "text-primary" : "text-muted-foreground"}`}
          title={autoSpeak ? "كتم الصوت" : "تشغيل الصوت"}>
          {autoSpeak ? <Volume2 className="size-4" /> : <VolumeX className="size-4" />}
        </button>

        <button type="button" onClick={() => void reset()}
          className="p-1.5 rounded-full text-muted-foreground hover:text-foreground transition-colors"
          title="محادثة جديدة">
          <RotateCw className="size-4" />
        </button>
      </div>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-4 space-y-4 min-h-0">
        {isEmpty && (
          <div className="text-center py-4">
            <div className="text-3xl mb-2">🌙</div>
            <p className="text-xs text-muted-foreground mb-4 max-w-xs mx-auto">{dict.assistant.disclaimer}</p>
            <div className="flex flex-col gap-1.5">
              {dict.assistant.suggestions.slice(0, 3).map((s) => (
                <button key={s} onClick={() => send(s)} dir={isRtl ? "rtl" : "ltr"}
                  className="text-start text-xs p-2.5 rounded-xl border border-border/60 bg-muted/40 hover:bg-muted hover:border-accent/40 transition-colors leading-relaxed">
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((m) => {
          const text = m.parts.map((p) => (p.type === "text" ? p.text : "")).join("");
          const isStreamingThis = status === "streaming" && m.role === "assistant"
            && m === [...messages].reverse().find((x) => x.role === "assistant");
          const source: ContextSource = messageSources[m.id] ?? (isStreamingThis ? contextSourceRef.current : "none");

          if (m.role === "user") {
            return (
              <div key={m.id} className="flex justify-end" dir={isRtl ? "rtl" : "ltr"}>
                <div className="max-w-[85%] rounded-2xl px-3 py-2 bg-primary text-primary-foreground text-sm leading-relaxed">
                  {text}
                </div>
              </div>
            );
          }
          return (
            <div key={m.id} dir={isRtl ? "rtl" : "ltr"}>
              <div className="text-[10px] font-semibold text-accent mb-1">{dict.brand.name}</div>
              <div className="prose prose-sm max-w-none text-foreground prose-headings:text-foreground prose-strong:text-foreground">
                <ReactMarkdown>{text}</ReactMarkdown>
              </div>
              {source !== "none" && <SourceBadge source={source} />}
            </div>
          );
        })}

        {isLoading && status === "submitted" && (
          <p className="text-xs text-muted-foreground italic animate-pulse">{dict.assistant.thinking}</p>
        )}

        {/* Budget / Turnstile / profile errors now shown via UpgradePrompt modal below */}

        {/* ── Turnstile widget for anon users (first-message gate) ──────── */}
        {!isLoggedIn && TURNSTILE_ENABLED && messages.length === 0 && !turnstileToken && (
          <div className="pt-2">
            <TurnstileWidget
              onToken={(token) => setTurnstileToken(token)}
              onError={() => setTurnstileToken(null)}
              consumed={turnstileConsumed}
              theme="auto"
              size="flexible"
            />
          </div>
        )}
      </div>

      {/* Input bar */}
      <div className="border-t border-border/60 p-3 shrink-0 bg-background">
        <div className="flex gap-2 items-end">
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(input); } }}
            placeholder={dict.assistant.placeholder}
            rows={1}
            dir={isRtl ? "rtl" : "ltr"}
            className="flex-1 resize-none rounded-xl border border-border bg-muted/40 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-accent/40 max-h-24 overflow-y-auto"
          />
          {/* Stop button — shown when speaking, listening, thinking or streaming */}
          {(speaking || listening || isLoading) && (
            <button type="button"
              onClick={() => {
                if (status === "streaming") savePartialRef.current?.(messages);
                stopSpeaking();
                if (listening) void toggleMic();
                stopStream();
              }}
              title="إيقاف"
              className="shrink-0 size-10 rounded-xl bg-red-500 text-white flex items-center justify-center hover:bg-red-600 transition-colors shadow-sm">
              <Square className="size-4 fill-current" />
            </button>
          )}
          {SR && (
            <button type="button"
              onClick={() => void toggleMic()}
              title={listening ? "إيقاف التسجيل" : "تحدث لإملاء سؤالك"}
              className={`shrink-0 size-10 rounded-xl flex items-center justify-center transition-all ${
                listening
                  ? "bg-red-500 text-white animate-pulse shadow-md"
                  : "bg-muted/60 text-foreground/60 hover:bg-muted hover:text-foreground"
              }`}>
              {listening ? <MicOff className="size-4" /> : <Mic className="size-4" />}
            </button>
          )}
          <button type="button"
            onClick={() => send(input)}
            disabled={isLoading || !input.trim()}
            className="shrink-0 size-10 rounded-xl bg-eshfaa-gradient text-white flex items-center justify-center disabled:opacity-50 hover:scale-105 active:scale-95 transition-transform">
            {isLoading ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
          </button>
        </div>
      </div>
    </div>
    </>
  );
}
