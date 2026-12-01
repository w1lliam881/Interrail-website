"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Compass, House, Luggage, PenLine, UsersRound } from "lucide-react";
import { useCopy } from "@/i18n/copy";
import { Toaster } from "@/components/ui/toaster";
import { cn } from "@/lib/utils";
import { SiteHeader } from "./site-header";
import { SiteFooter } from "./site-footer";
import { shellCopy } from "./shell-copy";

/** One shell for the whole demo: header, content, footer, mobile bottom navigation and toasts. */
export function AppShell({ children }: { children: React.ReactNode }) {
  const c = useCopy(shellCopy);
  const pathname = usePathname();
  const items = [
    { href: "/", label: c.nav.home, icon: House, active: pathname === "/" },
    { href: "/explore", label: c.nav.explore, icon: Compass, active: /^\/(explore|destinations|gems|stories|journeys|place)/.test(pathname) },
    { href: "/plan", label: c.nav.planShort, icon: PenLine, active: pathname.startsWith("/plan") },
    { href: "/trips", label: c.nav.trips, icon: Luggage, active: pathname.startsWith("/trips") || pathname.startsWith("/hub") },
    { href: "/community", label: c.nav.community, icon: UsersRound, active: pathname.startsWith("/community") },
  ];
  // Full-bleed, app-like views hide the footer.
  const bare = /^\/(explore$|trips\/(?!passport$)[^/]+$|plan)/.test(pathname);

  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <main id="main" className="flex-1 pb-20 md:pb-0">{children}</main>
      {!bare && <SiteFooter />}
      <nav
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-line bg-paper/95 backdrop-blur-md md:hidden"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
        aria-label={c.mainNav}
      >
        {items.map(({ href, label, icon: Icon, active }) => (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn("flex flex-col items-center gap-1 py-2.5 text-[10.5px] font-medium transition-colors", active ? "text-signal" : "text-muted")}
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
