import { notFound } from "next/navigation";
import { gemById, gems } from "@/features/demo/content/gems";
import { GemPage } from "@/components/explore/gem-page";

export function generateStaticParams() {
  return gems.map((g) => ({ id: g.id }));
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!gemById[id]) notFound();
  return <GemPage id={id} />;
}
