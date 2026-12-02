"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Bell, CalendarCheck, MessageCircle, Receipt, Route, Ticket, UserPlus, Vote } from "lucide-react";
import { useI18n } from "@/i18n/provider";
import { useCopy } from "@/i18n/copy";
import { demo, useDemo, type NotificationKind } from "@/features/demo/store";
import { Avatar } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import { ago, shellCopy } from "./shell-copy";

const icons: Record<NotificationKind, typeof Bell> = {
  message: MessageCircle, invite: UserPlus, vote: Vote, itinerary: Route, expense: Receipt, social: UserPlus, booking: Ticket, system: CalendarCheck,
};

/** In-app notification centre (simulated group activity, invites, votes, expenses, bookings). */
export function Notifications({ light = false }: { light?: boolean }) {
  const c = useCopy(shellCopy);
  const { locale } = useI18n();
  const items = useDemo((s) => s.notifications);
  const unread = items.filter((n) => !n.read).length;
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={box} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label={`${c.notifications}${unread ? ` (${unread})` : ""}`}
        className={cn("relative grid size-10 place-items-center rounded-full transition-colors", light ? "text-white hover:bg-white/15" : "text-night hover:bg-surface")}
      >
        <Bell className="size-5" aria-hidden />
        {unread > 0 && <span className="absolute right-1.5 top-1.5 grid min-w-4 place-items-center rounded-full bg-rail px-1 font-mono text-[10px] leading-4 text-white">{unread}</span>}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="fixed inset-x-3 top-16 z-50 max-h-[70vh] overflow-y-auto rounded-2xl border border-line bg-paper text-ink shadow-lift sm:absolute sm:inset-x-auto sm:right-0 sm:top-12 sm:w-96"
          >
            <div className="sticky top-0 flex items-center justify-between border-b border-line bg-paper px-4 py-3">
              <p className="font-serif text-lg text-night">{c.notifications}</p>
              {unread > 0 && <button onClick={() => demo.markAllRead()} className="text-xs text-signal hover:underline">{c.markAll}</button>}
            </div>
            {items.length === 0 ? (
              <p className="px-4 py-8 text-center text-sm text-muted">{c.noNotifications}</p>
            ) : (
              <ul>
                {items.map((n) => {
                  const Icon = icons[n.kind];
                  return (
                    <li key={n.id}>
                      <Link
                        href={n.href}
                        onClick={() => {
                          demo.markRead(n.id);
                          setOpen(false);
                        }}
                        className={cn("flex gap-3 border-b border-line/70 px-4 py-3 transition-colors hover:bg-surface", !n.read && "bg-mint/60")}
                      >
                        {n.actorId ? <Avatar userId={n.actorId} size={34} /> : <span className="grid size-[34px] shrink-0 place-items-center rounded-full bg-surface text-night"><Icon className="size-4" aria-hidden /></span>}
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm text-night">{n.title[locale]}</span>
                          {n.body && <span className="block truncate text-xs text-muted">{n.body[locale]}</span>}
                        </span>
                        <span className="shrink-0 font-mono text-[10px] text-muted">{ago(n.createdAt, c.ago)}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
