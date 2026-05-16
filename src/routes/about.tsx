import { createFileRoute } from "@tanstack/react-router";
import { useT } from "@/i18n";
import logo from "@/assets/eshfaa.png";

export const Route = createFileRoute("/about")({
  head: () => ({ meta: [
    { title: "About Eshfaa" },
    { name: "description", content: "Eshfaa is a premium multilingual healthcare gateway dedicated to the guests of the Holy Mosques." },
  ]}),
  component: AboutPage,
});

function AboutPage() {
  const { dict } = useT();
  return (
    <div className="mx-auto max-w-4xl px-6 py-16">
      <div className="text-center mb-12">
        <img src={logo} alt="Eshfaa" className="size-32 mx-auto mb-6" />
        <h1 className="text-3xl sm:text-4xl rtl:text-xl rtl:sm:text-2xl font-bold mb-3 text-eshfaa-gradient">{dict.about.title}</h1>
        <p className="text-lg text-muted-foreground">{dict.about.subtitle}</p>
      </div>
      <div className="prose prose-lg max-w-none text-foreground/85">
        <p>{dict.about.body}</p>
      </div>
      <div className="mt-12 grid sm:grid-cols-3 gap-4">
        {["Saudi MoH", "WHO / EMRO", "CDC", "ADA · AHA · ESC", "Mass Gathering Medicine", "Saudi Specialist Societies"].map((s) => (
          <div key={s} className="rounded-2xl border border-border/60 bg-card p-5 text-center text-sm font-semibold text-foreground/80">{s}</div>
        ))}
      </div>
    </div>
  );
}
