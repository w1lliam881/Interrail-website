"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Compass, Home, Luggage, Map } from "lucide-react";
import { useI18n } from "@/i18n/provider";
import { cn } from "@/lib/utils";
import { Logo } from "./logo";
import { LanguageSwitch } from "./language-switch";
import { AccountStatus, ImportBanner } from "./account-status";

export function AppShell({ children }: { children: React.ReactNode }) {
  const { t } = useI18n();
  const pathname = usePathname();
  const n = t.app.nav;
  const items = [
    { href: "/app", label: n.home, icon: Home },
    { href: "/app/trips", label: n.trips, icon: Luggage },
    { href: "/app/map", label: n.map, icon: Map },
    { href: "/app/discover", label: n.discover, icon: Compass },
  ];
  const isActive = (href: string) => (href === "/app" ? pathname === "/app" : pathname.startsWith(href));

  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-30 border-b border-line bg-bg/90 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-8">
          <Logo href="/" />
          <nav className="hidden items-center gap-1 md:flex" aria-label={t.a11y.appNav}>
            {items.map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                aria-current={isActive(href) ? "page" : undefined}
                className={cn(
                  "relative px-3 py-2 text-sm transition-colors",
                  isActive(href) ? "text-night after:absolute after:inset-x-3 after:-bottom-[9px] after:h-0.5 after:bg-signal" : "text-muted hover:text-night",
                )}
              >
                {label}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-4">
            <LanguageSwitch className="hidden sm:flex" />
            <AccountStatus />
          </div>
        </div>
        <ImportBanner />
      </header>

      <main className="pb-28 md:pb-16">{children}</main>

      <nav
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-line bg-paper/95 backdrop-blur-md md:hidden"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
        aria-label={t.a11y.appNav}
      >
        {items.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            aria-current={isActive(href) ? "page" : undefined}
            className={cn("flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium", isActive(href) ? "text-signal" : "text-muted")}
          >
            <Icon className="size-5" strokeWidth={isActive(href) ? 2.2 : 1.7} aria-hidden />
            {label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
