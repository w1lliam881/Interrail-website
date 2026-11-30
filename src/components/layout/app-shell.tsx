"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Compass, FolderLock, Home, Luggage, Map, MoreHorizontal, Route, Settings, TrainFront, User, Wallet, X,
} from "lucide-react";
import { useI18n } from "@/i18n/provider";
import { cn } from "@/lib/utils";
import { Logo } from "./logo";
import { LanguageSwitch } from "./language-switch";

export function AppShell({ children }: { children: React.ReactNode }) {
  const { t } = useI18n();
  const pathname = usePathname();
  const [moreOpen, setMoreOpen] = useState(false);
  const n = t.app.nav;

  useEffect(() => setMoreOpen(false), [pathname]);

  const all = [
    { href: "/app", label: n.home, icon: Home },
    { href: "/app/trips", label: n.trips, icon: Luggage },
    { href: "/app/map", label: n.map, icon: Map },
    { href: "/app/itinerary", label: n.itinerary, icon: Route },
    { href: "/app/trains", label: n.trains, icon: TrainFront },
    { href: "/app/budget", label: n.budget, icon: Wallet },
    { href: "/app/bookings", label: n.bookings, icon: FolderLock },
    { href: "/app/discover", label: n.discover, icon: Compass },
    { href: "/app/profile", label: n.profile, icon: User },
    { href: "/app/settings", label: n.settings, icon: Settings },
  ];
  const primary = all.filter((i) => ["/app", "/app/trips", "/app/map", "/app/budget"].includes(i.href));
  const secondary = all.filter((i) => !primary.includes(i));
  const isActive = (href: string) => (href === "/app" ? pathname === "/app" : pathname.startsWith(href));

  return (
    <div className="min-h-dvh md:grid md:grid-cols-[15rem_1fr]">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-dvh flex-col border-r border-line bg-surface px-4 py-6 md:flex">
        <div className="px-2"><Logo href="/app" name={t.brand} /></div>
        <nav className="mt-8 flex flex-1 flex-col gap-1" aria-label={t.a11y.appNav}>
          {all.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              aria-current={isActive(href) ? "page" : undefined}
              className={cn(
                "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors",
                isActive(href) ? "bg-mint font-semibold text-forest" : "text-ink/75 hover:bg-bg hover:text-forest",
              )}
            >
              <Icon className="size-[18px]" aria-hidden />
              {label}
            </Link>
          ))}
        </nav>
        <LanguageSwitch className="self-start" />
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-line bg-bg/85 px-4 backdrop-blur-md md:hidden">
        <Logo href="/app" name={t.brand} />
        <LanguageSwitch />
      </header>

      <main className="pb-28 md:pb-10">{children}</main>

      {/* Mobile bottom nav */}
      <nav
        className="fixed inset-x-3 bottom-3 z-40 grid grid-cols-5 rounded-2xl border border-line bg-surface/95 p-1.5 shadow-lift backdrop-blur-md md:hidden"
        style={{ paddingBottom: "max(0.375rem, env(safe-area-inset-bottom))" }}
        aria-label={t.a11y.appNav}
      >
        {primary.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            aria-current={isActive(href) ? "page" : undefined}
            className={cn("flex flex-col items-center gap-1 rounded-xl py-2 text-[11px] font-medium", isActive(href) ? "bg-mint text-forest" : "text-muted")}
          >
            <Icon className="size-5" aria-hidden />
            {label}
          </Link>
        ))}
        <button
          onClick={() => setMoreOpen(true)}
          aria-expanded={moreOpen}
          className={cn("flex flex-col items-center gap-1 rounded-xl py-2 text-[11px] font-medium", secondary.some((s) => isActive(s.href)) ? "bg-mint text-forest" : "text-muted")}
        >
          <MoreHorizontal className="size-5" aria-hidden />
          {n.more}
        </button>
      </nav>

      {/* Mobile "more" sheet */}
      <AnimatePresence>
        {moreOpen && (
          <>
            <motion.div className="fixed inset-0 z-40 bg-forest/30 md:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setMoreOpen(false)} />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label={n.more}
              className="fixed inset-x-0 bottom-0 z-50 rounded-t-3xl bg-surface p-5 pb-8 md:hidden"
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 30, stiffness: 320 }}
            >
              <div className="mb-4 flex items-center justify-between">
                <p className="font-serif text-xl text-forest">{n.more}</p>
                <button onClick={() => setMoreOpen(false)} className="grid size-9 place-items-center rounded-full bg-bg" aria-label={t.a11y.close}>
                  <X className="size-4" />
                </button>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {secondary.map(({ href, label, icon: Icon }) => (
                  <Link key={href} href={href} className="flex flex-col items-center gap-2 rounded-2xl border border-line py-4 text-xs font-medium text-ink">
                    <Icon className="size-5 text-forest" aria-hidden />
                    {label}
                  </Link>
                ))}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
