"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useI18n } from "@/i18n/provider";
import { cn } from "@/lib/utils";
import { Logo } from "./logo";
import { LanguageSwitch } from "./language-switch";

/** Transparent over the hero photo, solid paper once scrolled. */
export function SiteHeader() {
  const { t } = useI18n();
  const [solid, setSolid] = useState(false);
  useEffect(() => {
    const on = () => setSolid(window.scrollY > window.innerHeight * 0.7);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  return (
    <header className={cn("fixed inset-x-0 top-0 z-40 transition-colors duration-300", solid ? "border-b border-line bg-bg/90 backdrop-blur-md" : "bg-gradient-to-b from-night/50 to-transparent")}>
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-8">
        <Logo light={!solid} />
        <nav className={cn("hidden items-center gap-8 text-sm md:flex", solid ? "text-ink" : "text-white/85")} aria-label={t.a11y.mainNav}>
          <a href="#route" className="hover:text-signal">{t.nav.route}</a>
          <a href="#destinations" className="hover:text-signal">{t.nav.destinations}</a>
          <a href="#pricing" className="hover:text-signal">{t.nav.pricing}</a>
        </nav>
        <div className="flex items-center gap-4">
          <LanguageSwitch light={!solid} className="hidden sm:flex" />
          <Link
            href="/app"
            className={cn(
              "whitespace-nowrap rounded-full px-3.5 py-2 text-xs font-medium transition-colors sm:px-4 sm:text-sm",
              solid ? "bg-night text-white hover:bg-forest" : "bg-white text-night hover:bg-paper",
            )}
          >
            {t.nav.openApp}
          </Link>
        </div>
      </div>
    </header>
  );
}
