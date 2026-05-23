import { Link } from "@tanstack/react-router";
import { Lock, Sparkles, IdCard, AlertCircle } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

/**
 * Modal shown when an API returns 429/401/403 with a recognised reason.
 *
 * UX rule: dismissable (close button works) so the user can re-read their
 * conversation context. The server-side gate stays enforced — the modal
 * re-opens on the next blocked request.
 */

export interface BudgetErrorInfo {
  reason: string;
  message: string;
  tier?: string;
  remaining?: { messages: number; tokens: number };
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  error: BudgetErrorInfo | null;
}

function titleFor(reason: string): string {
  switch (reason) {
    case "profile_incomplete":  return "أكمل بيانات التحقق للمتابعة";
    case "anon_message_cap":    return "انتهت رسائل التجربة المجانية";
    case "anon_token_cap":      return "انتهى رصيد التجربة المجانية";
    case "daily_token_cap":     return "تم الوصول للحد اليومي";
    case "monthly_token_cap":   return "تم الوصول للحد الشهري";
    case "daily_voice_cap":     return "تم الوصول للحد اليومي للصوت";
    case "monthly_voice_cap":   return "تم الوصول للحد الشهري للصوت";
    case "ip_rate_limit":       return "طلبات كثيرة جداً من شبكتك";
    case "turnstile_required":  return "يرجى إكمال التحقق البشري";
    case "voice_disabled":      return "المحادثة الصوتية للمشتركين";
    case "auth_required":       return "سجّل دخولك لتفعيل المحادثة الصوتية";
    default:                    return "تم الوصول لحد الاستخدام";
  }
}

function iconFor(reason: string) {
  if (reason === "profile_incomplete")  return IdCard;
  if (reason === "turnstile_required")  return Sparkles;
  if (reason.includes("ip_rate"))       return AlertCircle;
  return Lock;
}

export default function UpgradePrompt({ open, onOpenChange, error }: Props) {
  if (!error) return null;
  const Icon = iconFor(error.reason);

  // Decide CTAs based on reason + tier
  const isProfileGate = error.reason === "profile_incomplete";
  const isAnon = error.tier === "anon" || error.reason === "auth_required";
  const isFree = error.tier === "free";
  const isPaid = error.tier === "monthly" || error.tier === "annual" || error.tier === "lifetime";
  const isVoiceCapHit = error.reason === "daily_voice_cap" || error.reason === "monthly_voice_cap";
  const isTokenCapHit = error.reason === "daily_token_cap" || error.reason === "monthly_token_cap";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent dir="rtl" className="sm:max-w-md">
        <DialogHeader>
          <div className="mx-auto size-14 rounded-full bg-amber-100 dark:bg-amber-950/40 flex items-center justify-center mb-2">
            <Icon className="size-7 text-amber-600" />
          </div>
          <DialogTitle className="text-center text-base font-bold">
            {titleFor(error.reason)}
          </DialogTitle>
          <DialogDescription className="text-center text-xs leading-relaxed">
            {error.message}
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-2 pt-2">
          {/* Profile gate has its own single CTA */}
          {isProfileGate ? (
            <Link
              to="/profile"
              onClick={() => onOpenChange(false)}
              className="w-full rounded-full bg-eshfaa-gradient text-white py-2.5 text-sm font-bold text-center hover:opacity-90 transition-opacity">
              إكمال البيانات
            </Link>
          ) : isAnon ? (
            <>
              <Link
                to="/register"
                onClick={() => onOpenChange(false)}
                className="w-full rounded-full bg-eshfaa-gradient text-white py-2.5 text-sm font-bold text-center hover:opacity-90 transition-opacity">
                إنشاء حساب مجاني
              </Link>
              <Link
                to="/login"
                onClick={() => onOpenChange(false)}
                className="w-full rounded-full border border-border py-2.5 text-sm font-bold text-center hover:bg-muted transition-colors">
                تسجيل الدخول
              </Link>
            </>
          ) : isFree ? (
            <Link
              to="/pricing"
              onClick={() => onOpenChange(false)}
              className="w-full rounded-full bg-eshfaa-gradient text-white py-2.5 text-sm font-bold text-center hover:opacity-90 transition-opacity">
              ترقية الباقة
            </Link>
          ) : isPaid ? (
            <>
              {/* Paid user hit a cap → topup page (or upgrade tier if it makes sense) */}
              {(isVoiceCapHit || isTokenCapHit) && (
                <Link
                  to="/topup"
                  onClick={() => onOpenChange(false)}
                  className="w-full rounded-full bg-eshfaa-gradient text-white py-2.5 text-sm font-bold text-center hover:opacity-90 transition-opacity">
                  شحن إضافي — 20 ر.س
                </Link>
              )}
              <Link
                to="/pricing"
                onClick={() => onOpenChange(false)}
                className="w-full rounded-full border border-border py-2.5 text-sm font-bold text-center hover:bg-muted transition-colors">
                {error.tier === "monthly" ? "ترقية لباقة أعلى" : "عرض الباقات"}
              </Link>
            </>
          ) : (
            // Fallback — generic upgrade
            <Link
              to="/pricing"
              onClick={() => onOpenChange(false)}
              className="w-full rounded-full bg-eshfaa-gradient text-white py-2.5 text-sm font-bold text-center hover:opacity-90 transition-opacity">
              عرض الباقات
            </Link>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
