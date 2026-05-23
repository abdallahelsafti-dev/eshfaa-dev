import { BookOpen, Globe } from "lucide-react";

export type ContextSource = "rag" | "tavily" | "none";

export function SourceBadge({ source }: { source: ContextSource }) {
  if (source === "rag") return (
    <div className="inline-flex items-center gap-1.5 mt-3 px-3 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-400/30 text-emerald-700 dark:text-emerald-400 text-xs font-semibold shadow-sm">
      <BookOpen className="size-3.5 shrink-0" />
      <span>من مراجع إشفاء</span>
      <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse shrink-0" />
    </div>
  );
  if (source === "tavily") return (
    <div className="inline-flex items-center gap-1.5 mt-3 px-3 py-1.5 rounded-xl bg-blue-500/10 border border-blue-400/30 text-blue-700 dark:text-blue-400 text-xs font-semibold shadow-sm">
      <Globe className="size-3.5 shrink-0" />
      <span>بحث الويب المباشر</span>
      <span className="size-1.5 rounded-full bg-blue-500 animate-pulse shrink-0" />
    </div>
  );
  return null;
}
