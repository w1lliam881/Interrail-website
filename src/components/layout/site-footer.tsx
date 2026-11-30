"use client";

import Link from "next/link";
import { useI18n } from "@/i18n/provider";
import { Logo } from "./logo";
import { LanguageSwitch } from "./language-switch";

export function SiteFooter() {
  const { t } = useI18n();
  return (
    <footer className="border-t border-line bg-[#081823] text-ink/80">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-14 sm:px-8 md:grid-cols-[1fr_auto]">
        <div className="space-y-3">
          <Logo light />
          <p className="max-w-md text-sm">{t.footer.disclaimer}</p>
          <p className="meta text-white/60">{t.footer.map}</p>
        </div>
        <nav className="flex flex-col gap-2 text-sm md:items-end" aria-label={t.a11y.footerNav}>
          <Link href="/app" className="hover:text-white">{t.nav.openApp}</Link>
          <Link href="/credits" className="hover:text-white">{t.footer.credits}</Link>
          <LanguageSwitch light className="md:justify-end" />
        </nav>
      </div>
    </footer>
  );
}
