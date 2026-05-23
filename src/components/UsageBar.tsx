/**
 * Usage progress bar with traffic-light color coding.
 *
 *   <UsageBar label="Tokens" used={400_000} cap={750_000} unit="tokens" />
 *
 * Color states:
 *   <60%  green   — comfortable
 *   60-85% amber  — heads-up
 *   >85%   red    — near or past cap
 *
 * Set `cap={0}` to show an "unlimited" rendering (rare — only certain tiers).
 */

interface Props {
  label: string;
  used: number;
  cap: number;
  /** "tokens" | "minutes" — affects formatting of the right-side counter. */
  unit?: "tokens" | "minutes" | "seconds";
  /** Optional sub-label, e.g. "today" / "this month". */
  scope?: string;
  /** Compact size variant for tight UI (inline pills). */
  compact?: boolean;
}

function formatTokens(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(n >= 10_000_000 ? 0 : 1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(n >= 100_000 ? 0 : 1)}k`;
  return String(n);
}

function formatMinutes(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  if (mins === 0) return `${secs}s`;
  return secs > 0 ? `${mins}m ${secs}s` : `${mins}m`;
}

export default function UsageBar({ label, used, cap, unit = "tokens", scope, compact }: Props) {
  const isUnlimited = cap === 0;
  const pct = isUnlimited ? 0 : Math.min(100, Math.round((used / cap) * 100));

  const tone =
    pct >= 85 ? "bg-red-500"   :
    pct >= 60 ? "bg-amber-500" :
                "bg-emerald-500";

  const trackTone =
    pct >= 85 ? "bg-red-100 dark:bg-red-950/40"   :
    pct >= 60 ? "bg-amber-100 dark:bg-amber-950/40" :
                "bg-emerald-100 dark:bg-emerald-950/40";

  const format = unit === "tokens"
    ? formatTokens
    : formatMinutes;

  return (
    <div className={compact ? "space-y-1" : "space-y-1.5"}>
      <div className="flex items-baseline justify-between gap-2">
        <div className="flex items-baseline gap-1.5 min-w-0">
          <span className={`font-semibold ${compact ? "text-xs" : "text-sm"} text-foreground truncate`}>{label}</span>
          {scope && <span className={`text-muted-foreground ${compact ? "text-[10px]" : "text-xs"}`}>{scope}</span>}
        </div>
        <span className={`font-mono tabular-nums ${compact ? "text-[10px]" : "text-xs"} text-muted-foreground shrink-0`}>
          {isUnlimited
            ? "∞"
            : `${format(used)} / ${format(cap)}`}
        </span>
      </div>
      <div className={`w-full ${compact ? "h-1.5" : "h-2"} rounded-full ${trackTone} overflow-hidden`}>
        <div
          className={`h-full ${tone} transition-all duration-500 ease-out`}
          style={{ width: `${isUnlimited ? 8 : pct}%` }}
          aria-valuenow={pct}
          aria-valuemin={0}
          aria-valuemax={100}
          role="progressbar"
        />
      </div>
    </div>
  );
}
