"use client";

import Link from "next/link";
import { useState } from "react";
import { Menu, X } from "lucide-react";
import { useI18n } from "@/i18n/provider";
import { LinkButton } from "@/components/ui/button";
import { Logo } from "./logo";
import { LanguageSwitch } from "./language-switch";

export function SiteHeader() {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const links = [
    { href: "/#how", label: t.nav.howItWorks },
    { href: "/#pricing", label: t.nav.pricing },
    { href: "/demo", label: t.nav.demo },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-line/70 bg-bg/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Logo name={t.brand} />
        <nav className="hidden items-center gap-7 text-sm text-ink md:flex" aria-label={t.a11y.mainNav}>
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="transition-colors hover:text-forest-light">
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="hidden items-center gap-3 md:flex">
          <LanguageSwitch />
          <LinkButton href="/login" variant="ghost" size="sm">{t.nav.login}</LinkButton>
          <LinkButton href="/app" size="sm">{t.nav.openApp}</LinkButton>
        </div>
        <button className="grid size-10 place-items-center rounded-full md:hidden" onClick={() => setOpen(!open)} aria-expanded={open} aria-label={t.a11y.menu}>
          {open ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
      </div>
      {open && (
        <div className="border-t border-line bg-bg px-4 pb-5 pt-2 md:hidden">
          <nav className="flex flex-col" aria-label={t.a11y.mobileNav}>
            {links.map((l) => (
              <Link key={l.href} href={l.href} onClick={() => setOpen(false)} className="border-b border-line py-3 text-base">
                {l.label}
              </Link>
            ))}
          </nav>
          <div className="mt-4 flex items-center justify-between gap-3">
            <LanguageSwitch />
            <div className="flex gap-2">
              <LinkButton href="/login" variant="secondary" size="sm">{t.nav.login}</LinkButton>
              <LinkButton href="/app" size="sm">{t.nav.openApp}</LinkButton>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
