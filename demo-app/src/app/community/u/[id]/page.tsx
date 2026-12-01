import { notFound } from "next/navigation";
import { users, userById } from "@/features/demo/content/users";
import { ProfilePage } from "@/components/community/profile";

export function generateStaticParams() {
  return users.map((u) => ({ id: u.id }));
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!userById[id]) notFound();
  return <ProfilePage id={id} />;
}
