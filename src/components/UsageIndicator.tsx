/**
 * Small live counter in the chat header showing how close the user is to
 * their monthly token cap. Click → navigates to /profile for full details.
 *
 * Color-coded:
 *   <60%  green   — comfortable
 *   60-85% amber  — heads-up
 *   >85%   red    — near or past cap
 *
 * Parent components hold a ref and call `refresh()` after each successful
 * AI response so the counter stays current without polling.
 */

import { useEffect, useImperativeHandle, forwardRef, useState, useCallback } from "react";
import type { Tier, TierLimits } from "@/lib/tier-limits";
import type { UsageSummary } from "@/lib/usage";

interface UsageData {
  tier: Tier;
  limits: TierLimits;
  usage: UsageSummary | null;
  authenticated: boolean;
}

export interface UsageIndicatorHandle {
  /** Re-fetch /api/usage. Called by parent after onFinish. */
  refresh: () => void;
}

const UsageIndicator = forwardRef<UsageIndicatorHandle>((_props, ref) => {
  const [data, setData] = useState<UsageData | null>(null);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/usage");
      if (!res.ok) return;
      const json = (await res.json()) as UsageData;
      setData(json);
    } catch {
      /* silent — non-critical */
    }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);
  useImperativeHandle(ref, () => ({ refresh }), [refresh]);

  // Hide for unauthenticated users — the modal already shows them their state
  if (!data || !data.authenticated || !data.usage) return null;
  const cap = data.usage.tokens.monthlyCap;
  if (cap === 0) return null;

  const pct = Math.min(100, Math.round((data.usage.tokens.monthlyUsed / cap) * 100));

  const wrap =
    pct >= 85 ? "bg-red-500/10 text-red-700 dark:text-red-400 ring-1 ring-red-500/30" :
    pct >= 60 ? "bg-amber-500/10 text-amber-700 dark:text-amber-400 ring-1 ring-amber-500/30" :
                "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 ring-1 ring-emerald-500/30";
  const dot =
    pct >= 85 ? "bg-red-500" :
    pct >= 60 ? "bg-amber-500" :
                "bg-emerald-500";

  const tooltip = `${data.usage.tokens.monthlyUsed.toLocaleString()} / ${cap.toLocaleString()} رسالة شهرياً`;

  return (
    <a
      href="/profile"
      title={tooltip}
      className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-bold transition-opacity hover:opacity-80 ${wrap}`}>
      <span className={`size-1.5 rounded-full ${dot} ${pct >= 85 ? "animate-pulse" : ""}`} />
      {pct}%
    </a>
  );
});

UsageIndicator.displayName = "UsageIndicator";
export default UsageIndicator;
