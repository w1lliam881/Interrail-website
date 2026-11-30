"use client";

import Link from "next/link";
import { useI18n } from "@/i18n/provider";
import { Logo } from "./logo";

export function SiteFooter() {
  const { t } = useI18n();
  return (
    <footer className="border-t border-line">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-center md:justify-between">
        <div className="space-y-2">
          <Logo name={t.brand} />
          <p className="max-w-md text-sm text-muted">{t.footer.disclaimer}</p>
        </div>
        <nav className="flex gap-6 text-sm text-muted" aria-label={t.a11y.footerNav}>
          <Link href="/how-it-works" className="hover:text-forest">{t.nav.howItWorks}</Link>
          <Link href="/pricing" className="hover:text-forest">{t.nav.pricing}</Link>
          <Link href="/privacy" className="hover:text-forest">{t.footer.privacy}</Link>
          <Link href="/terms" className="hover:text-forest">{t.footer.terms}</Link>
        </nav>
      </div>
    </footer>
  );
}
