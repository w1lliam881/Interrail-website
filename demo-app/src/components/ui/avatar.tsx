import Link from "next/link";
import { userById } from "@/features/demo/content/users";
import { cn } from "@/lib/utils";

const initials = (name: string) => name.split(/\s+/).map((p) => p[0]).slice(0, 2).join("").toUpperCase();

/** Monogram avatar for the fictional demo users (no stock portraits of real people). */
export function Avatar({ userId, size = 36, className, link = false, name: override }: { userId: string; size?: number; className?: string; link?: boolean; name?: string }) {
  const u = userById[userId];
  const name = override ?? u?.name ?? "?";
  const el = (
    <span
      className={cn("inline-grid shrink-0 select-none place-items-center rounded-full font-medium text-white ring-2 ring-paper", className)}
      style={{ width: size, height: size, background: u?.color ?? "#6c766f", fontSize: Math.max(10, size * 0.36) }}
      title={name}
      aria-hidden={!link}
    >
      {initials(name)}
    </span>
  );
  return link ? <Link href={`/community/u/${userId}`} aria-label={name} className="rounded-full">{el}</Link> : el;
}

export function AvatarStack({ ids, size = 28, max = 4 }: { ids: string[]; size?: number; max?: number }) {
  return (
    <span className="flex -space-x-2">
      {ids.slice(0, max).map((id) => <Avatar key={id} userId={id} size={size} />)}
      {ids.length > max && (
        <span className="inline-grid place-items-center rounded-full bg-surface text-[11px] text-ink ring-2 ring-paper" style={{ width: size, height: size }}>+{ids.length - max}</span>
      )}
    </span>
  );
}
