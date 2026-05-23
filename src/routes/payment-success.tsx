import { createFileRoute, Link } from "@tanstack/react-router";

export const Route = createFileRoute("/payment-success")({
  head: () => ({ meta: [{ title: "Payment Successful · Eshfaa" }] }),
  component: PaymentSuccess,
});

function PaymentSuccess() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center px-4" dir="rtl">
      <div className="text-center max-w-md">
        <div className="text-6xl mb-6">🎉</div>
        <h1 className="text-3xl font-extrabold mb-3">تم الدفع بنجاح!</h1>
        <p className="text-muted-foreground mb-2">
          أهلاً بك في إشفاء المتميز. اشتراكك مفعّل الآن.
        </p>
        <p className="text-sm text-muted-foreground mb-8">
          ستصلك رسالة تأكيد على بريدك الإلكتروني خلال دقائق.
        </p>
        <Link to="/assistant"
          className="inline-flex items-center gap-2 rounded-full bg-primary text-primary-foreground px-8 py-3 font-semibold hover:bg-primary/90 transition-colors">
          ابدأ مع المساعد الذكي ✨
        </Link>
      </div>
    </div>
  );
}
