"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Compass, Luggage, Map as MapIcon, PenLine } from "lucide-react";
import { useI18n } from "@/i18n/provider";
import { useTrips } from "@/features/trips/store";
import { latestTrip } from "@/features/trips/select";
import { Toaster } from "@/components/ui/toaster";
import { cn } from "@/lib/utils";
import { SiteHeader } from "./site-header";

export function AppShell({ children }: { children: React.ReactNode }) {
  const { t } = useI18n();
  const pathname = usePathname();
  const trips = useTrips();
  const mine = trips?.length ? latestTrip(trips) : null;
  const items = [
    { href: "/app/discover", label: t.nav.discover, icon: Compass, active: pathname.startsWith("/app/discover") || pathname.startsWith("/app/place") },
    { href: "/app/trips/new", label: t.nav.plan, icon: PenLine, active: pathname === "/app/trips/new" },
    { href: mine ? `/app/trips/${mine.id}` : "/app/trips", label: t.nav.trips, icon: Luggage, active: pathname.startsWith("/app/trips") && pathname !== "/app/trips/new" },
    { href: "/app/map", label: t.nav.map, icon: MapIcon, active: pathname.startsWith("/app/map") },
  ];

  return (
    <div className="min-h-dvh">
      <SiteHeader />
      <main id="main" className="pb-24 md:pb-16">{children}</main>
      <nav
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-line bg-paper/95 backdrop-blur-md md:hidden"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
        aria-label={t.a11y.appNav}
      >
        {items.map(({ href, label, icon: Icon, active }) => (
          <Link
            key={label}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn("flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium transition-colors", active ? "text-signal" : "text-muted")}
          >
            <Icon className="size-5" strokeWidth={active ? 2.1 : 1.6} aria-hidden />
            {label}
          </Link>
        ))}
      </nav>
      <Toaster />
    </div>
  );
}
