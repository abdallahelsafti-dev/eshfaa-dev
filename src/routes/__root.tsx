import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Outlet, createRootRouteWithContext, useRouter, useLocation, HeadContent, Scripts } from "@tanstack/react-router";
import { Toaster } from "@/components/ui/sonner";
import { LanguageProvider } from "@/i18n";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import WhatsAppButton from "@/components/WhatsAppButton";
import FloatingAssistant from "@/components/FloatingAssistant";
import appCss from "../styles.css?url";

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Eshfaa · Pilgrim Healthcare" },
      { name: "description", content: "Multilingual pilgrim healthcare platform: education library, AI Health Assistant and premium medical concierge by Eshfaa." },
      { property: "og:title", content: "Eshfaa · Your Healthcare Companion for Hajj & Umrah" },
      { property: "og:description", content: "Multilingual pilgrim healthcare platform: education library, AI Health Assistant and premium medical concierge by Eshfaa." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "Eshfaa · Your Healthcare Companion for Hajj & Umrah" },
      { name: "twitter:description", content: "Multilingual pilgrim healthcare platform: education library, AI Health Assistant and premium medical concierge by Eshfaa." },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "icon", type: "image/png", href: "/favicon.png" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFound,
  errorComponent: ErrorBoundary,
});

function RootShell({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <head><HeadContent /></head>
      <body>{children}<Scripts /></body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const location = useLocation();
  const hideFloating = ["/assistant", "/voice"].includes(location.pathname);

  return (
    <QueryClientProvider client={queryClient}>
      <LanguageProvider>
        <div className="flex flex-col min-h-screen">
          <Header />
          <main className="flex-1"><Outlet /></main>
          <Footer />
          <WhatsAppButton />
          {!hideFloating && <FloatingAssistant />}
        </div>
        <Toaster richColors />
      </LanguageProvider>
    </QueryClientProvider>
  );
}

function NotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-eshfaa-gradient">404</h1>
        <p className="mt-4 text-muted-foreground">This page could not be found.</p>
        <a href="/" className="mt-6 inline-block rounded-full bg-eshfaa-gradient text-white px-6 py-3 text-sm font-semibold">Go home</a>
      </div>
    </div>
  );
}

function ErrorBoundary({ error, reset }: { error: Error; reset: () => void }) {
  const router = useRouter();
  console.error(error);
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold">Something didn't load</h1>
        <p className="mt-2 text-sm text-muted-foreground">{error.message}</p>
        <button onClick={() => { router.invalidate(); reset(); }} className="mt-4 rounded-full bg-primary text-primary-foreground px-5 py-2 text-sm">Try again</button>
      </div>
    </div>
  );
}
