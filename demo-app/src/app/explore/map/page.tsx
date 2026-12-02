import { redirect } from "next/navigation";

/** The map now lives inside Explore (Feed | Grid | Map). Keeps old links working. */
export default async function MapPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const focus = typeof sp.focus === "string" ? `&focus=${encodeURIComponent(sp.focus)}` : "";
  redirect(`/explore?view=map${focus}`);
}
