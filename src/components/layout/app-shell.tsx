"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, Bookmark, CalendarDays, CircleUserRound, Compass, Home, Luggage, Map as MapIcon, PenLine, Route, Search, Settings, Star, UserRound } from "lucide-react";
import { useI18n } from "@/i18n/provider";
import { useAuth } from "@/features/auth/provider";
import { useSaved } from "@/features/saved/store";
import { useTrips } from "@/features/trips/store";
import { latestTrip } from "@/features/trips/select";
import { Toaster } from "@/components/ui/toaster";
import { Photo } from "@/components/ui/photo";
import { cn } from "@/lib/utils";
import { SiteHeader } from "./site-header";
import { Logo } from "./logo";
import { LanguageSwitch } from "./language-switch";
import { SyncError } from "./account-status";

/**
 * The planner's frame. Desktop: a rounded sidebar (as in the Warm Earth design) and a slim top bar.
 * Phone and tablet: the site header plus a bottom tab bar.
 */
export function AppShell({ children }: { children: React.ReactNode }) {
  const { t } = useI18n();
  const s = t.shell;
  const pathname = usePathname();
  const trips = useTrips();
  const mine = trips?.length ? latestTrip(trips) : null;
  const tripActive = pathname.startsWith("/app/trips") && pathname !== "/app/trips/new";
  // The planner is a focused flow with its own docked step bar; the tab bar would stack on top of it.
  const focusFlow = pathname === "/app/trips/new";
  const items = [
    { href: "/app/discover", label: t.nav.discover, icon: Compass, active: pathname.startsWith("/app/discover") || pathname.startsWith("/app/place") },
    { href: "/app/trips/new", label: t.nav.plan, icon: PenLine, active: pathname === "/app/trips/new" },
    { href: mine ? `/app/trips/${mine.id}` : "/app/trips", label: t.nav.trips, icon: Luggage, active: tripActive },
    { href: "/app/map", label: t.nav.map, icon: MapIcon, active: pathname.startsWith("/app/map") },
  ];
  const side = [
    { href: mine ? `/app/trips/${mine.id}` : "/app/trips", label: s.myTrip, icon: Home, active: tripActive },
    { href: "/app/journeys", label: s.journeys, icon: Route, active: pathname.startsWith("/app/journeys") },
    { href: "/app/trips/new", label: s.planner, icon: CalendarDays, active: pathname === "/app/trips/new" },
    { href: "/app/discover", label: s.discover, icon: Star, active: pathname.startsWith("/app/discover") || pathname.startsWith("/app/place") },
    { href: "/app/map", label: s.map, icon: MapIcon, active: pathname.startsWith("/app/map") },
  ];
  const account = [
    { href: "/app/profile", label: s.profile, icon: UserRound, active: pathname.startsWith("/app/profile") },
    { href: "/app/settings", label: s.settings, icon: Settings, active: pathname.startsWith("/app/settings") },
  ];

  return (
    <div className="min-h-dvh">
      <SiteHeader app />
      <aside className="fixed inset-y-4 left-4 z-40 hidden w-60 flex-col overflow-y-auto rounded-lg bg-paper p-4 shadow-soft lg:flex" aria-label={t.a11y.appNav}>
        <div className="px-2 pb-6 pt-2"><Logo /></div>
        <nav className="space-y-1">
          {side.map((l) => <SideLink key={l.label} {...l} />)}
        </nav>
        <div className="my-5 h-px bg-line" />
        <nav className="space-y-1" aria-label={s.settings}>
          {account.map((l) => <SideLink key={l.label} {...l} />)}
        </nav>
        <Link href="/app/journeys" className="group relative mt-auto block min-h-56 shrink-0 overflow-hidden rounded-lg text-white">
          <Photo id="hero-landwasser" alt="" sizes="240px" className="absolute inset-0" imgClassName="transition-transform duration-700 group-hover:scale-105" />
          <span className="absolute inset-0 bg-gradient-to-t from-deep/90 via-deep/30 to-transparent" aria-hidden />
          <span className="absolute inset-x-4 bottom-4">
            <span className="block font-serif text-xl leading-tight">{s.promoTitle}</span>
            <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-ivory px-3.5 py-2 text-xs font-medium text-deep">{s.promoCta} <ArrowRight className="size-3.5" aria-hidden /></span>
          </span>
        </Link>
      </aside>
      <div className="lg:pl-[17rem]">
        <DesktopBar />
        <main id="main" className={focusFlow ? undefined : "pb-28 md:pb-16"}>{children}</main>
      </div>
      {!focusFlow && <nav
        className="fixed inset-x-3 bottom-3 z-40 grid grid-cols-4 rounded-lg border border-line bg-paper/95 shadow-lift backdrop-blur-md md:hidden"
        style={{ marginBottom: "env(safe-area-inset-bottom)" }}
        aria-label={t.a11y.appNav}
      >
        {items.map(({ href, label, icon: Icon, active }) => (
          <Link
            key={label}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn("flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium transition-colors", active ? "text-leaf" : "text-muted")}
          >
            <span className={cn("grid h-7 w-12 place-items-center rounded-full transition-colors", active && "bg-mint")}><Icon className="size-5" strokeWidth={active ? 2.1 : 1.6} aria-hidden /></span>
            {label}
          </Link>
        ))}
      </nav>}
      <Toaster />
    </div>
  );
}

function SideLink({ href, label, icon: Icon, active }: { href: string; label: string; icon: typeof Home; active: boolean }) {
  return (
    <Link href={href} aria-current={active ? "page" : undefined}
      className={cn("flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm transition-colors", active ? "bg-bg font-medium text-night" : "text-ink hover:bg-surface hover:text-night")}>
      <Icon className={cn("size-[1.15rem]", active ? "text-leaf" : "text-muted")} aria-hidden />
      {label}
    </Link>
  );
}

/** Desktop: search, saved places, language and account – the sidebar holds the navigation. */
function DesktopBar() {
  const { t } = useI18n();
  const { user, enabled, ready } = useAuth();
  const saved = useSaved();
  return (
    <div className="sticky top-0 z-30 hidden justify-end px-8 pt-4 lg:flex">
      <div className="flex items-center gap-1 rounded-full bg-paper/90 p-1.5 shadow-soft backdrop-blur">
        <SyncError />
        <button onClick={() => window.dispatchEvent(new Event("otr-open-search"))} className="inline-flex h-9 items-center gap-2 rounded-full px-3.5 text-sm text-ink hover:bg-surface hover:text-night">
          <Search className="size-4" aria-hidden /> {t.nav.search} <kbd className="rounded border border-line px-1 font-mono text-[10px] text-muted">⌘K</kbd>
        </button>
        <Link href="/app/saved" className="inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-sm text-ink hover:bg-surface hover:text-night">
          <Bookmark className="size-4" aria-hidden /> {t.nav.saved}
          {saved.length > 0 && <span className="rounded-full bg-forest px-1.5 font-mono text-[10px] text-ivory">{saved.length}</span>}
        </Link>
        <LanguageSwitch className="px-2" />
        {enabled && ready && (
          <Link href={user ? "/app/profile" : "/login"} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-forest px-4 text-sm font-medium text-ivory hover:bg-forest-dark">
            <CircleUserRound className="size-4" aria-hidden /> {user ? t.auth.account : t.auth.guest}
          </Link>
        )}
      </div>
    </div>
  );
}
