"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { CircleUserRound } from "lucide-react";
import { useI18n } from "@/i18n/provider";
import { useAuth } from "@/features/auth/provider";
import { cn } from "@/lib/utils";
import { Logo } from "./logo";
import { LanguageSwitch } from "./language-switch";
import { ImportBanner, SyncError } from "./account-status";

/**
 * The one header used across the whole product.
 * `overlay`: transparent over a full-bleed photo until the user scrolls (homepage only).
 */
export function SiteHeader({ overlay = false }: { overlay?: boolean }) {
  const { t } = useI18n();
  const { user, enabled, ready } = useAuth();
  const pathname = usePathname();
  overlay = overlay && pathname === "/";
  const [scrolled, setScrolled] = useState(!overlay);

  useEffect(() => {
    if (!overlay) return;
    const on = () => setScrolled(window.scrollY > window.innerHeight * 0.75);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, [overlay]);

  const light = overlay && !scrolled;
  const links = [
    { href: "/app/discover", label: t.nav.discover },
    { href: "/app/trips", label: t.nav.trips },
  ];

  return (
    <>
    <a href="#main" className="sr-only z-[80] rounded-full bg-night px-4 py-2 text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-3">{t.a11y.skip}</a>
    <header
      className={cn(
        "inset-x-0 top-0 z-40 transition-colors duration-500",
        overlay ? "fixed" : "sticky",
        light ? "bg-transparent" : "border-b border-line bg-bg/90 backdrop-blur-md",
      )}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-8">
        <Logo light={light} />
        <nav className={cn("hidden items-center gap-8 text-[0.95rem] md:flex", light ? "text-white/85" : "text-ink")} aria-label={t.a11y.mainNav}>
          {links.map((l) => {
            const active = pathname.startsWith(l.href);
            return (
              <Link
                key={l.href}
                href={l.href}
                aria-current={active ? "page" : undefined}
                className={cn("relative py-1 transition-colors hover:text-signal", active && "after:absolute after:inset-x-0 after:-bottom-[19px] after:h-0.5 after:bg-signal")}
              >
                {l.label}
              </Link>
            );
          })}
        </nav>
        <div className="flex items-center gap-4">
          <LanguageSwitch light={light} className="hidden sm:flex" />
          <SyncError />
          {enabled && ready && user ? (
            <Link href="/app/profile" aria-label={t.auth.account} className={light ? "text-white" : "text-night"}>
              <CircleUserRound className="size-6" strokeWidth={1.5} aria-hidden />
            </Link>
          ) : (
            <Link
              href={enabled ? "/login" : "/app/trips"}
              className={cn(
                "whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium transition-colors",
                light ? "bg-white text-night hover:bg-paper" : "bg-night text-white hover:bg-forest",
              )}
            >
              {enabled ? t.auth.guest : t.nav.start}
            </Link>
          )}
        </div>
      </div>
      <ImportBanner />
    </header>
    </>
  );
}
