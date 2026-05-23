import { createFileRoute, Link } from "@tanstack/react-router";

export const Route = createFileRoute("/payment-failure")({
  head: () => ({ meta: [{ title: "Payment Failed · Eshfaa" }] }),
  component: PaymentFailure,
});

function PaymentFailure() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center px-4" dir="rtl">
      <div className="text-center max-w-md">
        <div className="text-6xl mb-6">😕</div>
        <h1 className="text-3xl font-extrabold mb-3">لم تكتمل عملية الدفع</h1>
        <p className="text-muted-foreground mb-8">
          حدث خطأ أثناء معالجة الدفع. لم يتم خصم أي مبلغ من حسابك.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link to="/pricing"
            className="inline-flex items-center justify-center gap-2 rounded-full bg-primary text-primary-foreground px-6 py-3 font-semibold hover:bg-primary/90 transition-colors">
            حاول مرة أخرى
          </Link>
          <Link to="/contact"
            className="inline-flex items-center justify-center gap-2 rounded-full border border-border px-6 py-3 font-semibold hover:bg-muted transition-colors">
            تواصل مع الدعم
          </Link>
        </div>
      </div>
    </div>
  );
}
