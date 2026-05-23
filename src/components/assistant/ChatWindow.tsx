import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { useEffect, useMemo, useRef, useState, useCallback } from "react";
import {
  Send, Zap, BrainCircuit, History, RotateCw,
  Plus, Trash2, MessageSquare, PanelLeftClose, Mic, MicOff,
} from "lucide-react";
import ReactMarkdown from "react-markdown";
import { useT } from "@/i18n";
import { toast } from "sonner";
import { showAiError } from "@/lib/ai-error";
import UpgradePrompt from "@/components/UpgradePrompt";
import UsageIndicator, { type UsageIndicatorHandle } from "@/components/UsageIndicator";
import { SourceBadge, type ContextSource } from "./SourceBadge";

// ── Types ─────────────────────────────────────────────────────────────────────

type SessionRow = { id: string; title: string; createdAt: number; updatedAt: number };
type HistoryMsg  = { id: string; role: "user" | "assistant"; content: string; createdAt: number };

function MessageBubble({ role, content, brandName, source }: { role: string; content: string; brandName: string; source?: ContextSource }) {
  if (role === "user") {
    return (
      <div className="flex justify-end">
        <div className="max-w-[85%] rounded-2xl px-4 py-2.5 bg-primary text-primary-foreground">
          <p className="text-sm whitespace-pre-wrap">{content}</p>
        </div>
      </div>
    );
  }
  return (
    <div className="max-w-[95%]">
      <div className="text-xs text-accent font-semibold mb-1.5">{brandName}</div>
      <div className="prose prose-sm max-w-none text-foreground prose-headings:text-foreground prose-strong:text-foreground prose-a:text-accent">
        <ReactMarkdown>{content}</ReactMarkdown>
      </div>
      {source && source !== "none" && <SourceBadge source={source} />}
    </div>
  );
}

// ── Speech Recognition (for mic dictation in ChatArea) ───────────────────────

type SRResult = { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }>; resultIndex: number };
interface SRInst { lang: string; continuous: boolean; interimResults: boolean; start(): void; stop(): void; abort(): void; onresult: ((e: SRResult) => void) | null; onerror: ((e: { error: string }) => void) | null; onend: (() => void) | null; onstart: (() => void) | null; }
type SRCtor = new () => SRInst;
function getSR(): SRCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: SRCtor; webkitSpeechRecognition?: SRCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}
const LANG_MAP: Record<string, string> = { ar: "ar-SA", en: "en-US", ur: "ur-PK", hi: "hi-IN", id: "id-ID", tr: "tr-TR", fr: "fr-FR", bn: "bn-IN" };

// ── ChatArea — per-session component (remounted on session change) ─────────────

function ChatArea({
  sessionId,
  onTitleSet,
  sidebarOpen,
  onToggleSidebar,
  isLoggedIn,
  onNewChat,
}: {
  sessionId: string | null;
  onTitleSet: (title: string) => void;
  sidebarOpen: boolean;
  onToggleSidebar: () => void;
  isLoggedIn: boolean;
  onNewChat: () => void;
}) {
  const { dict, locale } = useT();
  const [historyMsgs, setHistoryMsgs] = useState<HistoryMsg[]>([]);
  const [input, setInput] = useState("");
  const [modelChoice, setModelChoice] = useState<"fast" | "complex">("fast");
  const [titleSet, setTitleSet] = useState(false);
  const [messageSources, setMessageSources] = useState<Record<string, ContextSource>>({});
  const contextSourceRef = useRef<ContextSource>("none");
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const modelChoiceRef = useRef(modelChoice);
  modelChoiceRef.current = modelChoice;

  // Load history on mount
  useEffect(() => {
    if (!sessionId) { setHistoryMsgs([]); return; }
    fetch(`/api/chats?sessionId=${sessionId}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { messages: HistoryMsg[] } | null) => { if (data) setHistoryMsgs(data.messages); })
      .catch(() => {/* non-critical */});
  }, [sessionId]);

  const [budgetError, setBudgetError] = useState<{
    reason: string; message: string; tier?: string;
  } | null>(null);
  const skipNextErrorRef = useRef(false);
  const usageIndicatorRef = useRef<UsageIndicatorHandle>(null);

  const transport = useMemo(
    () => new DefaultChatTransport({
      api: "/api/chat",
      body: {
        get modelChoice() { return modelChoiceRef.current; },
        sessionId: sessionId ?? undefined,
      },
      fetch: async (url, init) => {
        const response = await window.fetch(url, init as RequestInit);
        const src = (response.headers.get("X-Context-Source") ?? "none") as ContextSource;
        contextSourceRef.current = src;
        if (response.status === 429 || response.status === 401 || response.status === 403) {
          try {
            const data = await response.clone().json() as {
              error?: string; reason?: string; message?: string; tier?: string;
            };
            if (data.error === "budget_exceeded" || data.error === "turnstile_required" || data.error === "profile_incomplete") {
              skipNextErrorRef.current = true;
              setBudgetError({
                reason: data.reason ?? data.error ?? "limit_reached",
                message: data.message ?? "Limit reached.",
                tier: data.tier,
              });
            }
          } catch { /* ignore */ }
        }
        return response;
      },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const prevStatusRef = useRef<string>("ready");
  const { messages, sendMessage, status } = useChat({
    id: sessionId ?? "anon",
    transport,
    onError: (e) => {
      if (skipNextErrorRef.current) { skipNextErrorRef.current = false; return; }
      showAiError(e);
    },
  });

  // When streaming finishes, associate the captured source with the last assistant message
  useEffect(() => {
    if (prevStatusRef.current === "streaming" && status === "ready") {
      const lastAssistant = [...messages].reverse().find((m) => m.role === "assistant");
      if (lastAssistant && contextSourceRef.current !== "none") {
        setMessageSources((prev) => ({ ...prev, [lastAssistant.id]: contextSourceRef.current }));
      }
      void usageIndicatorRef.current?.refresh();
    }
    prevStatusRef.current = status;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, historyMsgs, status]);

  useEffect(() => { inputRef.current?.focus(); }, [status]);

  // Auto-set session title from first user message
  useEffect(() => {
    if (titleSet || !sessionId || messages.length < 2) return;
    const firstUser = messages.find((m) => m.role === "user");
    if (!firstUser) return;
    const raw = firstUser.parts.map((p) => (p.type === "text" ? p.text : "")).join("").trim();
    const title = raw.length > 45 ? raw.slice(0, 44) + "…" : raw;
    setTitleSet(true);
    onTitleSet(title);
    fetch("/api/chats", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "update_title", sessionId, title }),
    }).catch(() => {});
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messages.length]);

  // Memory updates now handled server-side in /api/chat onFinish

  const isLoading = status === "submitted" || status === "streaming";

  function send(text: string) {
    const t = text.trim();
    if (!t || isLoading) return;
    sendMessage({ text: t });
    setInput("");
  }

  const isEmpty = historyMsgs.length === 0 && messages.length === 0;

  // ── Mic dictation ────────────────────────────────────────────────────────────
  const SR = useMemo(getSR, []);
  const recRef = useRef<SRInst | null>(null);
  const [listening, setListening] = useState(false);
  const bcp47 = LANG_MAP[locale] ?? "ar-SA";

  const toggleMic = useCallback(async () => {
    if (listening) { try { recRef.current?.stop(); } catch { /* noop */ } return; }
    if (!SR) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach(t => t.stop());
    } catch { return; }
    const rec = new SR();
    rec.lang = bcp47; rec.continuous = false; rec.interimResults = true;
    rec.onstart = () => setListening(true);
    rec.onresult = (e) => {
      let text = "";
      for (let i = e.resultIndex; i < e.results.length; i++) text += e.results[i][0]?.transcript ?? "";
      if (text) setInput(text);
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    recRef.current = rec;
    try { rec.start(); } catch { /* noop */ }
  }, [SR, bcp47, listening]);

  useEffect(() => () => { try { recRef.current?.abort(); } catch { /* noop */ } }, []);

  return (
    <>
    <UpgradePrompt
      open={!!budgetError}
      onOpenChange={(open) => { if (!open) setBudgetError(null); }}
      error={budgetError}
    />
    <div className="flex flex-col flex-1 min-w-0 min-h-0">
      {/* Header — matches LiveView layout */}
      <div className="flex items-center gap-2 px-3 py-2 border-b border-border/60 bg-soft-gradient shrink-0">
        {/* Model toggle */}
        <div className="flex items-center gap-0.5 bg-muted/70 rounded-full p-0.5 flex-1">
          <button onClick={() => setModelChoice("fast")} title="Fast"
            className={`flex items-center gap-1 text-xs px-2.5 py-1 rounded-full transition-colors ${
              modelChoice === "fast" ? "bg-background shadow text-foreground font-semibold" : "text-muted-foreground hover:text-foreground"
            }`}>
            <Zap className="size-3" /> {dict.assistant.modelFast}
          </button>
          <button onClick={() => setModelChoice("complex")} title="Deep"
            className={`flex items-center gap-1 text-xs px-2.5 py-1 rounded-full transition-colors ${
              modelChoice === "complex" ? "bg-background shadow text-foreground font-semibold" : "text-muted-foreground hover:text-foreground"
            }`}>
            <BrainCircuit className="size-3" /> {dict.assistant.modelDeep}
          </button>
        </div>

        <UsageIndicator ref={usageIndicatorRef} />

        {/* History / sidebar toggle */}
        {isLoggedIn && (
          <button type="button" onClick={onToggleSidebar}
            className={`p-1.5 rounded-full transition-colors ${sidebarOpen ? "text-primary bg-primary/10" : "text-muted-foreground hover:text-foreground"}`}
            title={dict.assistant.newConversation}>
            <History className="size-4" />
          </button>
        )}

        {/* New chat */}
        <button type="button" onClick={onNewChat}
          className="p-1.5 rounded-full text-muted-foreground hover:text-foreground transition-colors"
          title={dict.assistant.newConversation}>
          <RotateCw className="size-4" />
        </button>
      </div>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 sm:px-6 py-6 space-y-5 min-h-0">
        {isEmpty && (
          <div className="text-center py-8">
            <div className="text-4xl mb-3">🌙</div>
            <p className="text-sm text-muted-foreground mb-6 max-w-md mx-auto">{dict.assistant.disclaimer}</p>
            <div className="grid sm:grid-cols-2 gap-2 max-w-2xl mx-auto">
              {dict.assistant.suggestions.map((s) => (
                <button key={s} onClick={() => send(s)}
                  className="text-start text-sm p-3 rounded-xl border border-border/60 bg-muted/40 hover:bg-muted hover:border-accent/40 transition-colors">
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {historyMsgs.map((m) => (
          <MessageBubble key={m.id} role={m.role} content={m.content} brandName={dict.brand.name} />
        ))}

        {messages.map((m) => {
          const text = m.parts.map((p) => (p.type === "text" ? p.text : "")).join("");
          // Show live source during streaming on the last assistant msg, persisted after finish
          const isStreamingThis = status === "streaming" && m.role === "assistant" && m === [...messages].reverse().find((x) => x.role === "assistant");
          const source: ContextSource = messageSources[m.id] ?? (isStreamingThis ? contextSourceRef.current : "none");
          return <MessageBubble key={m.id} role={m.role} content={text} brandName={dict.brand.name} source={source} />;
        })}

        {isLoading && status === "submitted" && (
          <div className="text-sm text-muted-foreground italic animate-pulse">{dict.assistant.thinking}</div>
        )}

        {/* Budget / Turnstile / profile errors shown via UpgradePrompt modal */}
      </div>

      {/* Input */}
      <form onSubmit={(e) => { e.preventDefault(); send(input); }}
        className="border-t border-border/60 p-3 flex gap-2 bg-background shrink-0">
        <textarea
          ref={inputRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(input); } }}
          placeholder={dict.assistant.placeholder}
          rows={1}
          dir={locale === "ar" || locale === "ur" ? "rtl" : "ltr"}
          className="flex-1 resize-none rounded-xl border border-border bg-muted/40 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-accent/40"
        />
        {SR && (
          <button type="button" onClick={() => void toggleMic()} title={listening ? "إيقاف" : "تحدث"}
            className={`shrink-0 size-11 rounded-xl flex items-center justify-center transition-all ${listening ? "bg-red-500 text-white animate-pulse" : "bg-muted/60 text-foreground/60 hover:bg-muted hover:text-foreground"}`}>
            {listening ? <MicOff className="size-4" /> : <Mic className="size-4" />}
          </button>
        )}
        <button type="submit" disabled={isLoading || !input.trim()}
          className="shrink-0 size-11 rounded-xl bg-eshfaa-gradient text-white flex items-center justify-center disabled:opacity-50 hover:scale-105 transition-transform">
          <Send className="size-4" />
        </button>
      </form>
    </div>
    </>
  );
}

// ── ChatWindow — session management + sidebar ─────────────────────────────────

export default function ChatWindow({ compact = false, defaultSidebarOpen }: { compact?: boolean; defaultSidebarOpen?: boolean }) {
  const [sessions, setSessions] = useState<SessionRow[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(defaultSidebarOpen ?? !compact);

  useEffect(() => {
    fetch("/api/chats")
      .then((r) => {
        if (!r.ok) throw new Error("not logged in");
        return r.json() as Promise<{ sessions: SessionRow[] }>;
      })
      .then((data) => {
        setIsLoggedIn(true);
        setSessions(data.sessions);
        if (data.sessions.length > 0) setActiveId(data.sessions[0].id);
      })
      .catch(() => setIsLoggedIn(false));
  }, []);

  const createSession = useCallback(async () => {
    const r = await fetch("/api/chats", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "create" }),
    });
    const data = (await r.json()) as { session: SessionRow };
    setSessions((prev) => [data.session, ...prev]);
    setActiveId(data.session.id);
  }, []);

  const deleteSession = useCallback(async (id: string) => {
    await fetch("/api/chats", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "delete", sessionId: id }),
    });
    setSessions((prev) => {
      const next = prev.filter((s) => s.id !== id);
      if (activeId === id) setActiveId(next[0]?.id ?? null);
      return next;
    });
  }, [activeId]);

  const handleTitleSet = useCallback((title: string) => {
    setSessions((prev) => prev.map((s) => (s.id === activeId ? { ...s, title } : s)));
  }, [activeId]);

  return (
    <div className={`flex overflow-hidden ${compact ? "h-full" : "h-[min(82vh,820px)] rounded-3xl border border-border/60 bg-card shadow-eshfaa"}`}>

      {/* Sidebar */}
      {isLoggedIn && (
        <aside
          className={`shrink-0 border-r border-border/60 bg-muted/20 flex flex-col transition-all duration-200 overflow-hidden ${
            sidebarOpen ? "w-52 sm:w-60" : "w-0"
          }`}
        >
          <div className="flex items-center justify-between px-3 py-3 border-b border-border/60">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Chats</span>
            <button onClick={createSession}
              className="size-7 rounded-lg bg-primary/10 hover:bg-primary/20 text-primary flex items-center justify-center transition-colors"
              title="New chat">
              <Plus className="size-3.5" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto py-1">
            {sessions.length === 0 ? (
              <div className="px-4 py-6 text-center">
                <MessageSquare className="size-5 text-muted-foreground/50 mx-auto mb-2" />
                <p className="text-xs text-muted-foreground">No chats yet</p>
                <button onClick={createSession} className="mt-3 text-xs text-primary hover:underline">
                  Start one
                </button>
              </div>
            ) : (
              sessions.map((s) => (
                <div key={s.id}
                  className={`group flex items-center gap-2 px-3 py-2 mx-1 rounded-xl cursor-pointer transition-colors ${
                    s.id === activeId
                      ? "bg-primary/10 text-primary"
                      : "hover:bg-muted/60 text-foreground/80"
                  }`}
                  onClick={() => setActiveId(s.id)}>
                  <MessageSquare className="size-3.5 shrink-0 opacity-60" />
                  <span className="flex-1 text-xs truncate">{s.title}</span>
                  <button
                    onClick={(e) => { e.stopPropagation(); void deleteSession(s.id); }}
                    className="shrink-0 opacity-0 group-hover:opacity-100 size-5 rounded-md hover:bg-destructive/20 hover:text-destructive flex items-center justify-center transition-all"
                    title="Delete chat">
                    <Trash2 className="size-3" />
                  </button>
                </div>
              ))
            )}
          </div>

          <div className="p-2 border-t border-border/60">
            <button onClick={() => setSidebarOpen(false)}
              className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs text-muted-foreground hover:bg-muted/60 transition-colors">
              <PanelLeftClose className="size-3.5" /> Collapse
            </button>
          </div>
        </aside>
      )}


      {/* Chat area — key forces remount on session switch */}
      <ChatArea
        key={activeId ?? "anon"}
        sessionId={isLoggedIn ? activeId : null}
        onTitleSet={handleTitleSet}
        sidebarOpen={sidebarOpen}
        onToggleSidebar={() => setSidebarOpen((v) => !v)}
        isLoggedIn={isLoggedIn}
        onNewChat={createSession}
      />
    </div>
  );
}

