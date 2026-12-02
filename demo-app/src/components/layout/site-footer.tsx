"use client";

import Link from "next/link";
import { useCopy } from "@/i18n/copy";
import { Logo } from "./logo";
import { LanguageSwitch } from "./language-switch";
import { DemoBadge } from "./demo-badge";
import { shellCopy } from "./shell-copy";

export function SiteFooter() {
  const c = useCopy(shellCopy);
  return (
    <footer className="mt-16 bg-pine text-white/75">
      <div className="mx-auto grid max-w-[1400px] gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr] lg:px-8">
        <div className="space-y-4">
          <Logo light />
          <p className="font-serif text-xl text-white">{c.tagline}</p>
          <p className="max-w-md text-sm">{c.footer}</p>
          <DemoBadge light />
        </div>
        <nav className="flex flex-col gap-2 text-sm" aria-label={c.mainNav}>
          <Link href="/explore" className="hover:text-white">{c.nav.explore}</Link>
          <Link href="/plan" className="hover:text-white">{c.nav.plan}</Link>
          <Link href="/trips" className="hover:text-white">{c.nav.trips}</Link>
          <Link href="/hub" className="hover:text-white">{c.nav.hub}</Link>
          <Link href="/community" className="hover:text-white">{c.nav.community}</Link>
        </nav>
        <div className="flex flex-col gap-2 text-sm">
          <Link href="/trips/passport" className="hover:text-white">{c.passport}</Link>
          <Link href="/guide" className="hover:text-white">{c.guide}</Link>
          <Link href="/credits" className="hover:text-white">{c.credits}</Link>
          <LanguageSwitch light className="mt-2" />
        </div>
      </div>
    </footer>
  );
}
