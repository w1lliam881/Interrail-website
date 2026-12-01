import { notFound } from "next/navigation";
import { stories, storyById } from "@/features/demo/content/stories";
import { StoryPage } from "@/components/explore/story-page";

export function generateStaticParams() {
  return stories.map((s) => ({ id: s.id }));
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!storyById[id]) notFound();
  return <StoryPage id={id} />;
}
