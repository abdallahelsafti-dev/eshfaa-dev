import { createFileRoute } from "@tanstack/react-router";
import { useT } from "@/i18n";
import { TOPICS } from "@/content/topics";
import TopicCard from "@/components/TopicCard";

export const Route = createFileRoute("/library/")({
  head: () => ({ meta: [
    { title: "Health Library · Eshfaa" },
    { name: "description", content: "Ten illustrated pilgrim health topics — heat, hydration, diabetes, heart, elderly care and more." },
  ]}),
  component: LibraryIndex,
});

function LibraryIndex() {
  const { dict } = useT();
  return (
    <div className="mx-auto max-w-7xl px-6 py-16">
      <div className="max-w-2xl mb-10">
        <h1 className="text-4xl font-bold mb-3">{dict.home.topicsTitle}</h1>
        <p className="text-muted-foreground">{dict.home.topicsSubtitle}</p>
      </div>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {TOPICS.map((t) => <TopicCard key={t.slug} topic={t} />)}
      </div>
    </div>
  );
}
